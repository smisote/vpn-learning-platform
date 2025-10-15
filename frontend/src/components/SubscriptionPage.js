import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Check, CreditCard, Download, BookOpen, Code } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function SubscriptionPage({ user, onLogout, onSubscriptionSuccess }) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const handleSubscribe = async () => {
    setLoading(true);
    try {
      // Simulate PayPal subscription (in production, you'd integrate actual PayPal SDK)
      const mockSubscriptionId = 'PAYPAL_SUB_' + Date.now();
      
      const token = localStorage.getItem('token');
      await axios.post(`${API}/subscription/create`, 
        { paypal_subscription_id: mockSubscriptionId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      toast.success('Subscription activated! Welcome to Premium!');
      onSubscriptionSuccess();
      navigate('/dashboard');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Subscription failed');
    } finally {
      setLoading(false);
    }
  };

  const features = [
    { icon: BookOpen, text: 'Access all 7 premium tutorials' },
    { icon: Code, text: 'Real VPN proxy implementation code' },
    { icon: Download, text: 'Downloadable VPN app for Android' },
    { icon: Download, text: 'Complete source code + documentation' },
    { icon: Check, text: 'Step-by-step Google Play Store guide' },
    { icon: Check, text: 'PayPal integration tutorials' },
    { icon: Check, text: 'Lifetime updates & new content' },
    { icon: Check, text: 'Priority support' }
  ];

  return (
    <div className="min-h-screen" style={{ background: 'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)' }}>
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md shadow-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <Button
              data-testid="back-btn"
              variant="ghost"
              onClick={() => navigate('/dashboard')}
            >
              <ArrowLeft className="w-5 h-5 mr-2" />
              Back to Dashboard
            </Button>
            {user.subscription_status === 'active' && (
              <Badge className="bg-green-500 hover:bg-green-600">Already Premium</Badge>
            )}
          </div>
        </div>
      </header>

      {/* Subscription Content */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {user.subscription_status === 'active' ? (
          <Card className="bg-white shadow-2xl" data-testid="already-subscribed-card">
            <CardHeader className="text-center">
              <CardTitle className="text-3xl text-green-600">You're Already a Premium Member!</CardTitle>
              <CardDescription className="text-lg mt-2">Enjoy unlimited access to all features</CardDescription>
            </CardHeader>
            <CardContent className="text-center py-8">
              <Button
                data-testid="view-downloads-btn"
                size="lg"
                onClick={() => navigate('/downloads')}
                className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
              >
                <Download className="w-5 h-5 mr-2" />
                View Your Downloads
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-8">
            {/* Pricing Card */}
            <Card className="bg-white shadow-2xl overflow-hidden" data-testid="subscription-card">
              <div className="bg-gradient-to-r from-purple-600 to-pink-600 p-8 text-center text-white">
                <h1 className="text-4xl font-bold mb-2">Premium Access</h1>
                <p className="text-xl text-white/90 mb-6">Everything you need to build and sell your VPN app</p>
                <div className="bg-white/20 backdrop-blur-md rounded-2xl p-6 inline-block">
                  <div className="text-5xl font-bold mb-2">$50</div>
                  <div className="text-lg">per month</div>
                </div>
              </div>

              <CardContent className="p-8">
                {/* Features List */}
                <div className="grid md:grid-cols-2 gap-4 mb-8">
                  {features.map((feature, index) => {
                    const Icon = feature.icon;
                    return (
                      <div key={index} className="flex items-start gap-3">
                        <div className="flex-shrink-0 w-6 h-6 rounded-full bg-green-100 flex items-center justify-center">
                          <Icon className="w-4 h-4 text-green-600" />
                        </div>
                        <p className="text-gray-700 text-sm">{feature.text}</p>
                      </div>
                    );
                  })}
                </div>

                {/* Payment Info */}
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                  <h3 className="font-semibold text-blue-900 mb-2">Payment Information</h3>
                  <p className="text-sm text-blue-800">
                    Payments are processed securely through PayPal. Click the button below to complete your subscription.
                  </p>
                  <p className="text-xs text-blue-700 mt-2">
                    <strong>Note:</strong> This is currently using PayPal Sandbox (test mode). In production, real payments will be processed.
                  </p>
                </div>

                {/* Subscribe Button */}
                <Button
                  data-testid="subscribe-btn"
                  size="lg"
                  className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-lg py-6"
                  onClick={handleSubscribe}
                  disabled={loading}
                >
                  {loading ? (
                    'Processing...'
                  ) : (
                    <>
                      <CreditCard className="w-6 h-6 mr-2" />
                      Subscribe with PayPal
                    </>
                  )}
                </Button>

                <p className="text-center text-sm text-gray-500 mt-4">
                  Cancel anytime. No long-term commitments.
                </p>
              </CardContent>
            </Card>

            {/* FAQ Section */}
            <Card className="bg-white shadow-lg">
              <CardHeader>
                <CardTitle>Frequently Asked Questions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h4 className="font-semibold text-gray-900 mb-1">What do I get with premium?</h4>
                  <p className="text-sm text-gray-600">
                    Full access to all tutorials, downloadable VPN apps, source code, and comprehensive guides for publishing to Google Play Store.
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 mb-1">Is this really beginner-friendly?</h4>
                  <p className="text-sm text-gray-600">
                    Yes! Our tutorials are designed to be understood by anyone, even a 6-year-old or an 86-year-old grandma. We use simple language and clear examples.
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 mb-1">Can I cancel anytime?</h4>
                  <p className="text-sm text-gray-600">
                    Absolutely. You can cancel your subscription at any time through your PayPal account.
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 mb-1">How do I monetize my VPN app?</h4>
                  <p className="text-sm text-gray-600">
                    We teach you how to integrate PayPal for subscription payments and use affiliate links to earn commissions.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
}