from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, UploadFile, File
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import jwt
import bcrypt

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
JWT_SECRET = os.environ.get('JWT_SECRET', 'your-secret-key-change-in-production')
JWT_ALGORITHM = 'HS256'
JWT_EXPIRATION_HOURS = 24 * 30  # 30 days

security = HTTPBearer()

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# ==================== MODELS ====================

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    username: str
    email: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    subscription_status: str = "free"  # free, active
    subscription_end: Optional[datetime] = None

class UserRegister(BaseModel):
    username: str
    email: str
    password: str

class UserLogin(BaseModel):
    username: str
    password: str

class TutorialStep(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    step_number: int
    title: str
    content: str
    code_example: Optional[str] = None
    is_premium: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class DownloadFile(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    filename: str
    file_type: str  # apk, source_code, documentation
    download_url: str
    description: str
    uploaded_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Subscription(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    paypal_subscription_id: str
    status: str  # active, cancelled, expired
    amount: float
    start_date: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    end_date: datetime
    auto_renew: bool = True

# ==================== HELPER FUNCTIONS ====================

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str) -> str:
    payload = {
        'user_id': user_id,
        'exp': datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get('user_id')
        user = await db.users.find_one({'id': user_id}, {'_id': 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return User(**user)
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

# ==================== AUTH ROUTES ====================

@api_router.post("/auth/register")
async def register(user_data: UserRegister):
    # Check if user exists
    existing = await db.users.find_one({'$or': [{'username': user_data.username}, {'email': user_data.email}]}, {'_id': 0})
    if existing:
        raise HTTPException(status_code=400, detail="Username or email already exists")
    
    # Create user
    user = User(
        username=user_data.username,
        email=user_data.email
    )
    user_doc = user.model_dump()
    user_doc['password'] = hash_password(user_data.password)
    user_doc['created_at'] = user_doc['created_at'].isoformat()
    
    await db.users.insert_one(user_doc)
    token = create_token(user.id)
    
    return {'token': token, 'user': user}

@api_router.post("/auth/login")
async def login(credentials: UserLogin):
    user_doc = await db.users.find_one({'username': credentials.username}, {'_id': 0})
    if not user_doc or not verify_password(credentials.password, user_doc['password']):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Convert ISO string to datetime if needed
    if isinstance(user_doc.get('created_at'), str):
        user_doc['created_at'] = datetime.fromisoformat(user_doc['created_at'])
    if user_doc.get('subscription_end') and isinstance(user_doc['subscription_end'], str):
        user_doc['subscription_end'] = datetime.fromisoformat(user_doc['subscription_end'])
    
    user = User(**user_doc)
    token = create_token(user.id)
    
    return {'token': token, 'user': user}

@api_router.get("/auth/me", response_model=User)
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user

# ==================== TUTORIAL ROUTES ====================

@api_router.get("/tutorials", response_model=List[TutorialStep])
async def get_tutorials(current_user: User = Depends(get_current_user)):
    tutorials = await db.tutorials.find({}, {'_id': 0}).sort('step_number', 1).to_list(100)
    
    # Filter premium content for non-subscribers
    if current_user.subscription_status != "active":
        tutorials = [t for t in tutorials if not t.get('is_premium', False)]
    
    # Convert ISO strings to datetime
    for tutorial in tutorials:
        if isinstance(tutorial.get('created_at'), str):
            tutorial['created_at'] = datetime.fromisoformat(tutorial['created_at'])
    
    return tutorials

@api_router.get("/tutorials/{step_id}", response_model=TutorialStep)
async def get_tutorial(step_id: str, current_user: User = Depends(get_current_user)):
    tutorial = await db.tutorials.find_one({'id': step_id}, {'_id': 0})
    if not tutorial:
        raise HTTPException(status_code=404, detail="Tutorial not found")
    
    # Check premium access
    if tutorial.get('is_premium') and current_user.subscription_status != "active":
        raise HTTPException(status_code=403, detail="Premium subscription required")
    
    if isinstance(tutorial.get('created_at'), str):
        tutorial['created_at'] = datetime.fromisoformat(tutorial['created_at'])
    
    return TutorialStep(**tutorial)

# ==================== SUBSCRIPTION ROUTES ====================

class SubscriptionCreate(BaseModel):
    paypal_subscription_id: str

@api_router.post("/subscription/create")
async def create_subscription(subscription_data: SubscriptionCreate, current_user: User = Depends(get_current_user)):
    # Create subscription record
    subscription = Subscription(
        user_id=current_user.id,
        paypal_subscription_id=subscription_data.paypal_subscription_id,
        status="active",
        amount=50.0,
        end_date=datetime.now(timezone.utc) + timedelta(days=30)
    )
    
    sub_doc = subscription.model_dump()
    sub_doc['start_date'] = sub_doc['start_date'].isoformat()
    sub_doc['end_date'] = sub_doc['end_date'].isoformat()
    
    await db.subscriptions.insert_one(sub_doc)
    
    # Update user subscription status
    await db.users.update_one(
        {'id': current_user.id},
        {'$set': {
            'subscription_status': 'active',
            'subscription_end': sub_doc['end_date']
        }}
    )
    
    return {'message': 'Subscription activated', 'subscription': subscription}

@api_router.get("/subscription/status")
async def get_subscription_status(current_user: User = Depends(get_current_user)):
    subscription = await db.subscriptions.find_one(
        {'user_id': current_user.id, 'status': 'active'},
        {'_id': 0}
    )
    
    if not subscription:
        return {'status': 'free', 'subscription': None}
    
    # Convert ISO strings
    if isinstance(subscription.get('start_date'), str):
        subscription['start_date'] = datetime.fromisoformat(subscription['start_date'])
    if isinstance(subscription.get('end_date'), str):
        subscription['end_date'] = datetime.fromisoformat(subscription['end_date'])
    
    return {'status': 'active', 'subscription': Subscription(**subscription)}

# ==================== DOWNLOAD ROUTES ====================

@api_router.get("/downloads", response_model=List[DownloadFile])
async def get_downloads(current_user: User = Depends(get_current_user)):
    # Only premium users can access downloads
    if current_user.subscription_status != "active":
        raise HTTPException(status_code=403, detail="Premium subscription required")
    
    files = await db.downloads.find({}, {'_id': 0}).to_list(100)
    
    for file in files:
        if isinstance(file.get('uploaded_at'), str):
            file['uploaded_at'] = datetime.fromisoformat(file['uploaded_at'])
    
    return files

# ==================== ADMIN ROUTES (for seeding data) ====================

@api_router.post("/admin/seed-tutorials")
async def seed_tutorials():
    # Check if tutorials already exist
    existing_count = await db.tutorials.count_documents({})
    if existing_count > 0:
        return {'message': f'Tutorials already seeded ({existing_count} tutorials exist)'}
    tutorials_data = [
        {
            'step_number': 1,
            'title': 'Understanding VPN Basics',
            'content': '''A VPN (Virtual Private Network) hides your IP address by routing your internet traffic through a secure server. Here's what you need to know:

• **What is an IP Address?** - Your device's unique identifier on the internet
• **Why Hide It?** - Privacy, security, access geo-restricted content
• **How VPNs Work** - Encrypts your data and routes it through a VPN server
• **Key Benefits** - Anonymous browsing, secure public WiFi usage, bypass censorship''',
            'code_example': None,
            'is_premium': False
        },
        {
            'step_number': 2,
            'title': 'Setting Up PayPal for Monetization',
            'content': '''Learn how to set up PayPal to accept payments from your VPN app users:

• **Create PayPal Business Account** - Go to paypal.com/business
• **Get API Credentials** - Access your Client ID and Secret from Developer Dashboard
• **Set Up Subscriptions** - Create recurring payment plans ($50/month)
• **Test with Sandbox** - Use PayPal's test environment before going live''',
            'code_example': None,
            'is_premium': False
        },
        {
            'step_number': 3,
            'title': 'VPN Proxy Implementation Code',
            'content': '''Here's a simple VPN proxy implementation using Python. This code creates a basic proxy server that routes traffic:

**Key Concepts:**
• Socket Programming - Handle network connections
• Port Forwarding - Route traffic through your server
• Encryption - Secure data transmission
• DNS Configuration - Prevent DNS leaks''',
            'code_example': '''import socket
import threading
import select

class SimpleVPNProxy:
    def __init__(self, host='0.0.0.0', port=8080):
        self.host = host
        self.port = port
        self.server = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        self.server.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        
    def start(self):
        self.server.bind((self.host, self.port))
        self.server.listen(5)
        print(f"VPN Proxy running on {self.host}:{self.port}")
        
        while True:
            client, addr = self.server.accept()
            threading.Thread(target=self.handle_client, args=(client,)).start()
    
    def handle_client(self, client):
        # Receive client request
        request = client.recv(4096)
        
        # Parse target server from request
        first_line = request.split(b'\\n')[0]
        url = first_line.split(b' ')[1]
        
        # Forward request to target server
        # Add encryption here for production
        target = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        target.connect((url, 80))
        target.send(request)
        
        # Forward response back to client
        response = target.recv(4096)
        client.send(response)
        
        client.close()
        target.close()

if __name__ == "__main__":
    proxy = SimpleVPNProxy()
    proxy.start()''',
            'is_premium': True
        },
        {
            'step_number': 4,
            'title': 'Adding PayPal Integration to Your App',
            'content': '''Integrate PayPal payments into your VPN app:

**Frontend Integration:**
• Install PayPal SDK for your platform
• Create payment buttons
• Handle successful payments

**Backend Integration:**
• Verify PayPal webhooks
• Update user subscription status
• Handle payment failures and renewals''',
            'code_example': '''// React PayPal Integration
import { PayPalScriptProvider, PayPalButtons } from "@paypal/react-paypal-js";

function SubscribeButton() {
  return (
    <PayPalScriptProvider options={{ 
      "client-id": "YOUR_PAYPAL_CLIENT_ID",
      vault: true,
      intent: "subscription"
    }}>
      <PayPalButtons
        createSubscription={(data, actions) => {
          return actions.subscription.create({
            plan_id: "YOUR_PLAN_ID"
          });
        }}
        onApprove={(data) => {
          alert("Subscription successful! ID: " + data.subscriptionID);
          // Update backend with subscription
        }}
      />
    </PayPalScriptProvider>
  );
}''',
            'is_premium': True
        },
        {
            'step_number': 5,
            'title': 'Rebranding Your VPN App',
            'content': '''Make the VPN app your own by customizing:

• **App Name & Logo** - Create your unique brand identity
• **Color Scheme** - Change colors to match your brand
• **App Icon** - Design a memorable icon
• **Package Name** - Rename the app package (com.yourcompany.vpn)
• **Splash Screen** - Add your branded loading screen

**Tools You'll Need:**
• Android Studio (for Android apps)
• Xcode (for iOS apps)
• Image editor (Canva, Figma, Photoshop)''',
            'code_example': None,
            'is_premium': True
        },
        {
            'step_number': 6,
            'title': 'Publishing to Google Play Store',
            'content': '''Step-by-step guide to publish your VPN app:

**1. Create Developer Account**
• Go to play.google.com/console
• Pay one-time $25 registration fee

**2. Prepare Your App**
• Generate signed APK/AAB file
• Create app screenshots (at least 2)
• Write app description (explain VPN features)
• Design feature graphic (1024x500px)

**3. Fill Out Store Listing**
• App name and description
• Category: Tools
• Content rating questionnaire
• Privacy policy URL (required!)

**4. Upload & Submit**
• Upload APK/AAB file
• Set pricing (Free or Paid)
• Submit for review (takes 1-7 days)

**5. After Approval**
• Share your Play Store link
• Promote on social media
• Monitor reviews and ratings''',
            'code_example': None,
            'is_premium': True
        },
        {
            'step_number': 7,
            'title': 'Making Money with Your VPN App',
            'content': '''Multiple ways to monetize your VPN app:

**1. Subscription Model**
• Monthly: $5-15/month
• Yearly: $50-120/year (better value)
• Free trial: 7 days to hook users

**2. Affiliate Marketing**
• Promote VPN servers/services
• Earn commission per referral
• Your affiliate link: https://jointherealworld.com/?a=pmrtlfddd8

**3. In-App Ads**
• Show ads in free version
• Remove ads in premium version

**4. White Label & Resell**
• Sell the rebranded app to others
• Charge $100-500 per license
• Offer customization services

**Pro Tips:**
• Start with free version + ads
• Offer premium features (faster servers, no logs)
• Bundle with other privacy tools
• Build email list for marketing''',
            'code_example': None,
            'is_premium': True
        }
    ]
    
    for tutorial_data in tutorials_data:
        tutorial = TutorialStep(**tutorial_data)
        doc = tutorial.model_dump()
        doc['created_at'] = doc['created_at'].isoformat()
        await db.tutorials.insert_one(doc)
    
    return {'message': f'{len(tutorials_data)} tutorials seeded successfully'}

@api_router.post("/admin/seed-downloads")
async def seed_downloads():
    # Check if downloads already exist
    existing_count = await db.downloads.count_documents({})
    if existing_count > 0:
        return {'message': f'Downloads already seeded ({existing_count} downloads exist)'}
    downloads_data = [
        {
            'filename': 'VPN-App-Android.apk',
            'file_type': 'apk',
            'download_url': '#',
            'description': 'Ready-to-rebrand Android VPN app (upload your APK here)'
        },
        {
            'filename': 'VPN-Source-Code.zip',
            'file_type': 'source_code',
            'download_url': '#',
            'description': 'Complete source code with documentation'
        },
        {
            'filename': 'Setup-Guide.pdf',
            'file_type': 'documentation',
            'download_url': '#',
            'description': 'Detailed setup and customization guide'
        }
    ]
    
    for download_data in downloads_data:
        download = DownloadFile(**download_data)
        doc = download.model_dump()
        doc['uploaded_at'] = doc['uploaded_at'].isoformat()
        await db.downloads.insert_one(doc)
    
    return {'message': f'{len(downloads_data)} download files seeded successfully'}

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()