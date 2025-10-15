import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Lock, CheckCircle2, Copy, Check } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function TutorialView({ user, onLogout }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [tutorial, setTutorial] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetchTutorial();
  }, [id]);

  const fetchTutorial = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/tutorials/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setTutorial(response.data);
    } catch (error) {
      if (error.response?.status === 403) {
        toast.error('Premium subscription required');
        navigate('/subscribe');
      } else {
        toast.error('Failed to load tutorial');
        navigate('/dashboard');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCopyCode = () => {
    if (tutorial?.code_example) {
      navigator.clipboard.writeText(tutorial.code_example);
      setCopied(true);
      toast.success('Code copied to clipboard!');
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen" style={{ background: 'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)' }}>
        <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-purple-600"></div>
      </div>
    );
  }

  if (!tutorial) return null;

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
            <div className="flex items-center gap-3">
              {user.subscription_status === 'active' && (
                <Badge className="bg-green-500 hover:bg-green-600">Premium Member</Badge>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Tutorial Content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-2xl shadow-xl p-8 mb-8" data-testid="tutorial-content">
          {/* Tutorial Header */}
          <div className="mb-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-16 h-16 rounded-full bg-gradient-to-r from-purple-600 to-pink-600 flex items-center justify-center text-white font-bold text-2xl">
                {tutorial.step_number}
              </div>
              <div className="flex-1">
                <h1 className="text-3xl font-bold text-gray-900">{tutorial.title}</h1>
              </div>
              {tutorial.is_premium ? (
                <Badge className="bg-gradient-to-r from-yellow-400 to-orange-500">
                  <Lock className="w-4 h-4 mr-1" />
                  Premium
                </Badge>
              ) : (
                <Badge variant="outline" className="bg-green-50 text-green-700 border-green-300">
                  <CheckCircle2 className="w-4 h-4 mr-1" />
                  Free
                </Badge>
              )}
            </div>
          </div>

          {/* Tutorial Content */}
          <div className="prose max-w-none">
            <div className="text-gray-700 leading-relaxed whitespace-pre-wrap mb-6">
              {tutorial.content}
            </div>

            {/* Code Example */}
            {tutorial.code_example && (
              <div className="mt-8">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-xl font-semibold text-gray-900">Code Example</h3>
                  <Button
                    data-testid="copy-code-btn"
                    variant="outline"
                    size="sm"
                    onClick={handleCopyCode}
                  >
                    {copied ? (
                      <>
                        <Check className="w-4 h-4 mr-2" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4 mr-2" />
                        Copy Code
                      </>
                    )}
                  </Button>
                </div>
                <pre className="bg-gray-900 text-gray-100 p-6 rounded-lg overflow-x-auto">
                  <code>{tutorial.code_example}</code>
                </pre>
              </div>
            )}
          </div>
        </div>

        {/* Affiliate & PayPal Info */}
        {tutorial.step_number >= 2 && (
          <Card className="bg-gradient-to-r from-blue-500 to-purple-600 text-white">
            <CardContent className="p-6">
              <h3 className="text-xl font-bold mb-3">Your Monetization Links</h3>
              <div className="space-y-3">
                <div>
                  <p className="font-semibold mb-1">PayPal:</p>
                  <code className="bg-white/20 px-3 py-1 rounded text-sm">@DidiorAcostaRosado</code>
                </div>
                <div>
                  <p className="font-semibold mb-1">Affiliate Link:</p>
                  <a
                    href="https://jointherealworld.com/?a=pmrtlfddd8"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm underline hover:text-yellow-300 break-all"
                  >
                    https://jointherealworld.com/?a=pmrtlfddd8
                  </a>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}