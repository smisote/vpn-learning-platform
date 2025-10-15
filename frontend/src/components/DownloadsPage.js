import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Download, FileText, Code, Smartphone, Info } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function DownloadsPage({ user, onLogout }) {
  const navigate = useNavigate();
  const [downloads, setDownloads] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user.subscription_status !== 'active') {
      toast.error('Premium subscription required');
      navigate('/subscribe');
      return;
    }
    fetchDownloads();
  }, []);

  const fetchDownloads = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/downloads`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setDownloads(response.data);
    } catch (error) {
      toast.error('Failed to load downloads');
    } finally {
      setLoading(false);
    }
  };

  const getFileIcon = (fileType) => {
    switch (fileType) {
      case 'apk':
        return Smartphone;
      case 'source_code':
        return Code;
      case 'documentation':
        return FileText;
      default:
        return Download;
    }
  };

  const handleDownload = (file) => {
    if (file.download_url === '#') {
      toast.info('Upload feature coming soon! Contact admin to upload files.');
    } else {
      window.open(file.download_url, '_blank');
    }
  };

  return (
    <div className="min-h-screen" style={{ background: 'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)' }}>
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md shadow-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <Button
              data-testid="back-to-dashboard-btn"
              variant="ghost"
              onClick={() => navigate('/dashboard')}
            >
              <ArrowLeft className="w-5 h-5 mr-2" />
              Back to Dashboard
            </Button>
            <Badge className="bg-green-500 hover:bg-green-600">Premium Member</Badge>
          </div>
        </div>
      </header>

      {/* Downloads Content */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Your Downloads</h1>
          <p className="text-lg text-gray-700">
            Access all your premium content. Download VPN apps, source code, and documentation.
          </p>
        </div>

        {/* Info Banner */}
        <Card className="bg-blue-50 border-blue-200 mb-8">
          <CardContent className="p-6">
            <div className="flex items-start gap-3">
              <Info className="w-6 h-6 text-blue-600 flex-shrink-0 mt-1" />
              <div>
                <h3 className="font-semibold text-blue-900 mb-2">How to Use These Files</h3>
                <ul className="text-sm text-blue-800 space-y-1 list-disc list-inside">
                  <li>Download the Android APK and install it on your device</li>
                  <li>Use the source code to customize and rebrand the app</li>
                  <li>Follow the documentation for step-by-step setup instructions</li>
                  <li>Refer back to tutorials for detailed explanations</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Downloads List */}
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-t-4 border-b-4 border-purple-600"></div>
          </div>
        ) : downloads.length === 0 ? (
          <Card className="bg-white shadow-lg">
            <CardContent className="p-12 text-center">
              <Download className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">No downloads available yet. Check back soon!</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6">
            {downloads.map((file) => {
              const FileIcon = getFileIcon(file.file_type);
              return (
                <Card key={file.id} className="bg-white shadow-lg hover:shadow-xl transition-shadow" data-testid={`download-card-${file.file_type}`}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-4">
                        <div className="w-14 h-14 rounded-lg bg-gradient-to-r from-purple-600 to-pink-600 flex items-center justify-center">
                          <FileIcon className="w-8 h-8 text-white" />
                        </div>
                        <div>
                          <CardTitle className="text-xl">{file.filename}</CardTitle>
                          <CardDescription className="mt-1">{file.description}</CardDescription>
                        </div>
                      </div>
                      <Badge variant="outline" className="ml-4">
                        {file.file_type.replace('_', ' ').toUpperCase()}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <Button
                      data-testid={`download-btn-${file.file_type}`}
                      onClick={() => handleDownload(file)}
                      className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Download {file.filename}
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        {/* Additional Resources */}
        <Card className="bg-gradient-to-r from-purple-600 to-pink-600 text-white mt-8">
          <CardHeader>
            <CardTitle className="text-2xl">Need Help?</CardTitle>
            <CardDescription className="text-white/90 text-base">
              Check out our comprehensive tutorials and guides
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-white rounded-full"></div>
                <span>Step-by-step tutorial for app customization</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-white rounded-full"></div>
                <span>Google Play Store publishing guide</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-white rounded-full"></div>
                <span>PayPal integration instructions</span>
              </div>
            </div>
            <Button
              data-testid="view-tutorials-btn"
              onClick={() => navigate('/dashboard')}
              variant="secondary"
              className="mt-6 bg-white text-purple-600 hover:bg-gray-100"
            >
              View All Tutorials
            </Button>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}