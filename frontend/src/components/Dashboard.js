import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { BookOpen, Download, CreditCard, LogOut, Lock, CheckCircle2, ArrowRight } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function Dashboard({ user, onLogout }) {
  const [tutorials, setTutorials] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchTutorials();
    seedData();
  }, []);

  const seedData = async () => {
    try {
      const token = localStorage.getItem('token');
      await axios.post(`${API}/admin/seed-tutorials`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      await axios.post(`${API}/admin/seed-downloads`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
    } catch (error) {
      // Ignore if already seeded
    }
  };

  const fetchTutorials = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/tutorials`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setTutorials(response.data);
    } catch (error) {
      toast.error('Failed to load tutorials');
    } finally {
      setLoading(false);
    }
  };

  const handleTutorialClick = (tutorial) => {
    if (tutorial.is_premium && user.subscription_status !== 'active') {
      toast.error('This is premium content. Subscribe to unlock!');
      navigate('/subscribe');
      return;
    }
    navigate(`/tutorial/${tutorial.id}`);
  };

  return (
    <div className="min-h-screen" style={{ background: 'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)' }}>
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md shadow-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-r from-purple-600 to-pink-600 flex items-center justify-center text-white font-bold">
                V
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">VPN Learning Hub</h1>
                <p className="text-sm text-gray-600">Welcome, {user.username}!</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {user.subscription_status === 'active' ? (
                <Badge className="bg-green-500 hover:bg-green-600" data-testid="premium-badge">Premium Member</Badge>
              ) : (
                <Button
                  data-testid="upgrade-header-btn"
                  onClick={() => navigate('/subscribe')}
                  size="sm"
                  className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
                >
                  <CreditCard className="w-4 h-4 mr-2" />
                  Upgrade
                </Button>
              )}
              <Button data-testid="logout-btn" variant="outline" size="sm" onClick={onLogout}>
                <LogOut className="w-4 h-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Hero Banner */}
        <div className="bg-gradient-to-r from-purple-600 to-pink-600 rounded-2xl p-8 mb-8 text-white shadow-xl" data-testid="hero-banner">
          <h2 className="text-3xl sm:text-4xl font-bold mb-4">Start Your VPN App Journey Today!</h2>
          <p className="text-lg mb-6 text-white/90">
            Learn how to build, monetize, and publish your own VPN app. Simple tutorials designed for absolute beginners.
          </p>
          <div className="flex flex-wrap gap-4">
            {user.subscription_status === 'active' ? (
              <Button
                data-testid="view-downloads-btn"
                onClick={() => navigate('/downloads')}
                size="lg"
                className="bg-white text-purple-600 hover:bg-gray-100"
              >
                <Download className="w-5 h-5 mr-2" />
                View Downloads
              </Button>
            ) : (
              <Button
                data-testid="get-premium-btn"
                onClick={() => navigate('/subscribe')}
                size="lg"
                className="bg-white text-purple-600 hover:bg-gray-100"
              >
                Get Premium Access - $50/month
              </Button>
            )}
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card className="bg-white shadow-lg">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">Total Tutorials</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-4xl font-bold text-purple-600">{tutorials.length}</p>
            </CardContent>
          </Card>
          <Card className="bg-white shadow-lg">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">Your Progress</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-4xl font-bold text-pink-600">
                {tutorials.filter(t => !t.is_premium || user.subscription_status === 'active').length}/{tutorials.length}
              </p>
            </CardContent>
          </Card>
          <Card className="bg-white shadow-lg">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">Subscription</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-green-600">
                {user.subscription_status === 'active' ? 'Active' : 'Free'}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Tutorials List */}
        <div className="bg-white rounded-2xl shadow-xl p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-2xl font-bold text-gray-900">Learning Path</h3>
              <p className="text-gray-600 mt-1">Follow these steps to build your VPN app</p>
            </div>
            <BookOpen className="w-8 h-8 text-purple-600" />
          </div>

          {loading ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-t-4 border-b-4 border-purple-600"></div>
            </div>
          ) : (
            <div className="space-y-4">
              {tutorials.map((tutorial, index) => (
                <Card
                  key={tutorial.id}
                  className="card-hover cursor-pointer transition-all"
                  onClick={() => handleTutorialClick(tutorial)}
                  data-testid={`tutorial-card-${tutorial.step_number}`}
                >
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-4 flex-1">
                        <div className="flex-shrink-0">
                          <div className="w-12 h-12 rounded-full bg-gradient-to-r from-purple-600 to-pink-600 flex items-center justify-center text-white font-bold text-lg">
                            {tutorial.step_number}
                          </div>
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <h4 className="text-lg font-semibold text-gray-900">{tutorial.title}</h4>
                            {tutorial.is_premium && (
                              <Badge className="bg-gradient-to-r from-yellow-400 to-orange-500" data-testid={`premium-badge-${tutorial.step_number}`}>
                                <Lock className="w-3 h-3 mr-1" />
                                Premium
                              </Badge>
                            )}
                            {!tutorial.is_premium && (
                              <Badge variant="outline" className="bg-green-50 text-green-700 border-green-300">
                                <CheckCircle2 className="w-3 h-3 mr-1" />
                                Free
                              </Badge>
                            )}
                          </div>
                          <p className="text-gray-600 text-sm line-clamp-2">{tutorial.content.substring(0, 150)}...</p>
                        </div>
                      </div>
                      <ArrowRight className="w-5 h-5 text-gray-400 flex-shrink-0 ml-4" />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* CTA Section */}
        {user.subscription_status !== 'active' && (
          <div className="mt-8 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-2xl p-8 text-center shadow-xl">
            <h3 className="text-3xl font-bold text-gray-900 mb-4">Ready to Unlock Everything?</h3>
            <p className="text-lg text-gray-800 mb-6">
              Get instant access to premium tutorials, downloadable VPN apps, source code, and step-by-step guides.
            </p>
            <Button
              data-testid="cta-subscribe-btn"
              onClick={() => navigate('/subscribe')}
              size="lg"
              className="bg-gray-900 hover:bg-gray-800 text-white"
            >
              Subscribe Now - $50/month
            </Button>
          </div>
        )}
      </main>
    </div>
  );
}