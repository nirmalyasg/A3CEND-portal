import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Users, Calendar, TrendingUp, BarChart3, Shield, Zap, 
  MessageSquare, FileText, Target, Clock, Globe, Smartphone,
  CreditCard, Settings, Award, Brain, ArrowRight
} from "lucide-react";
import { Link } from "react-router-dom";

const FeaturesPage = () => {
  const featureCategories = [
    {
      title: "Client Management",
      description: "Complete tools to manage your coaching relationships",
      features: [
        {
          icon: <Users className="h-6 w-6 text-blue-600" />,
          title: "Client Profiles",
          description: "Comprehensive client profiles with engagement history, goals, and progress tracking."
        },
        {
          icon: <MessageSquare className="h-6 w-6 text-green-600" />,
          title: "Session Notes",
          description: "Structured session notes with action items and follow-up reminders."
        },
        {
          icon: <Target className="h-6 w-6 text-purple-600" />,
          title: "Goal Tracking",
          description: "SMART goal setting and progress monitoring with visual dashboards."
        },
        {
          icon: <FileText className="h-6 w-6 text-orange-600" />,
          title: "Document Management",
          description: "Secure file sharing and document storage for coaching materials."
        }
      ]
    },
    {
      title: "Scheduling & Automation",
      description: "Streamline your booking and administrative tasks",
      features: [
        {
          icon: <Calendar className="h-6 w-6 text-red-600" />,
          title: "Smart Scheduling",
          description: "Automated booking with calendar sync, time zone detection, and availability management."
        },
        {
          icon: <Clock className="h-6 w-6 text-indigo-600" />,
          title: "Reminders & Notifications",
          description: "Automated email and SMS reminders for sessions and action items."
        },
        {
          icon: <Globe className="h-6 w-6 text-teal-600" />,
          title: "Time Zone Support",
          description: "Automatic time zone detection and conversion for global coaching."
        },
        {
          icon: <Smartphone className="h-6 w-6 text-pink-600" />,
          title: "Mobile Access",
          description: "Full-featured mobile app for coaching on the go."
        }
      ]
    },
    {
      title: "Assessment & Analytics",
      description: "Measure progress and demonstrate impact",
      features: [
        {
          icon: <BarChart3 className="h-6 w-6 text-yellow-600" />,
          title: "360° Assessments",
          description: "Comprehensive multi-rater assessments with detailed competency analysis."
        },
        {
          icon: <TrendingUp className="h-6 w-6 text-emerald-600" />,
          title: "Progress Analytics",
          description: "Visual progress tracking with charts, trends, and milestone reporting."
        },
        {
          icon: <Brain className="h-6 w-6 text-violet-600" />,
          title: "AI Insights",
          description: "AI-powered analysis of assessment results and coaching recommendations."
        },
        {
          icon: <Award className="h-6 w-6 text-amber-600" />,
          title: "Competency Framework",
          description: "Industry-standard competency models for structured development."
        }
      ]
    },
    {
      title: "Business Management",
      description: "Run your coaching business professionally",
      features: [
        {
          icon: <CreditCard className="h-6 w-6 text-cyan-600" />,
          title: "Payment Processing",
          description: "Integrated Stripe and Razorpay for secure payment collection and invoicing."
        },
        {
          icon: <Shield className="h-6 w-6 text-red-500" />,
          title: "Security & Privacy",
          description: "Enterprise-grade security with GDPR compliance and data encryption."
        },
        {
          icon: <Settings className="h-6 w-6 text-gray-600" />,
          title: "White Label Options",
          description: "Customize the platform with your branding and domain."
        },
        {
          icon: <Zap className="h-6 w-6 text-blue-500" />,
          title: "API Integration",
          description: "Connect with your favorite tools via REST API and webhooks."
        }
      ]
    }
  ];

  const coreCapabilities = [
    {
      title: "For Individual Coaches",
      features: [
        "Unlimited client management",
        "Session scheduling and notes",
        "Assessment tools and reporting",
        "Payment processing",
        "Client portal access",
        "Mobile app included"
      ],
      highlight: "Perfect for growing your practice"
    },
    {
      title: "For Coaching Companies", 
      features: [
        "Multi-coach team management",
        "Centralized client database",
        "Advanced analytics and reporting",
        "Custom branding options",
        "Enterprise security",
        "Dedicated support"
      ],
      highlight: "Scale your coaching organization"
    },
    {
      title: "For Enterprise Organizations",
      features: [
        "Employee coaching programs",
        "Leadership development tracking",
        "ROI measurement tools",
        "Integration with HR systems",
        "Compliance and audit trails",
        "Custom implementations"
      ],
      highlight: "Transform your workforce development"
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      {/* Navigation */}
      <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <Link to="/public" className="flex-shrink-0">
                <h1 className="text-2xl font-bold text-gray-900">A3cend</h1>
              </Link>
              <div className="hidden md:block">
                <div className="ml-10 flex items-baseline space-x-4">
                  <Link to="/public/features" className="text-blue-600 px-3 py-2 rounded-md text-sm font-medium">Features</Link>
                  <Link to="/public/pricing" className="text-gray-600 hover:text-gray-900 px-3 py-2 rounded-md text-sm font-medium">Pricing</Link>
                  <Link to="/public/about" className="text-gray-600 hover:text-gray-900 px-3 py-2 rounded-md text-sm font-medium">About</Link>
                  <Link to="/public/contact" className="text-gray-600 hover:text-gray-900 px-3 py-2 rounded-md text-sm font-medium">Contact</Link>
                </div>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <Link to="/auth">
                <Button variant="ghost">Sign In</Button>
              </Link>
              <Link to="/auth">
                <Button>Get Started</Button>
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto text-center">
          <Badge variant="secondary" className="mb-4">
            Comprehensive Feature Set
          </Badge>
          <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 mb-6">
            Everything You Need to
            <span className="text-blue-600"> Excel as a Coach</span>
          </h1>
          <p className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto">
            A3cend provides a complete suite of professional coaching tools designed to help you 
            deliver exceptional results, manage your business efficiently, and scale your impact.
          </p>
        </div>
      </section>

      {/* Feature Categories */}
      <section className="pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {featureCategories.map((category, categoryIndex) => (
            <div key={categoryIndex} className="mb-20">
              <div className="text-center mb-12">
                <h2 className="text-3xl font-bold text-gray-900 mb-4">{category.title}</h2>
                <p className="text-lg text-gray-600 max-w-2xl mx-auto">{category.description}</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {category.features.map((feature, featureIndex) => (
                  <Card key={featureIndex} className="h-full hover:shadow-lg transition-shadow border-0 shadow-md">
                    <CardHeader className="pb-3">
                      <div className="flex items-center space-x-3">
                        {feature.icon}
                        <CardTitle className="text-lg">{feature.title}</CardTitle>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <CardDescription className="text-gray-600">
                        {feature.description}
                      </CardDescription>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Core Capabilities */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Designed for Every Type of Coach
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Whether you're an individual coach, coaching company, or enterprise organization, 
              A3cend adapts to your unique needs and scale.
            </p>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {coreCapabilities.map((capability, index) => (
              <Card key={index} className="h-full relative overflow-hidden">
                <CardHeader>
                  <Badge className="w-fit mb-2">{capability.highlight}</Badge>
                  <CardTitle className="text-xl">{capability.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-3">
                    {capability.features.map((feature, featureIndex) => (
                      <li key={featureIndex} className="flex items-center space-x-2">
                        <div className="h-2 w-2 bg-blue-600 rounded-full"></div>
                        <span className="text-gray-700">{feature}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Integration Section */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Seamless Integrations
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Connect A3cend with the tools you already use to create a unified coaching ecosystem.
            </p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {[
              "Google Calendar", "Outlook", "Zoom", "Microsoft Teams",
              "Stripe", "PayPal", "Slack", "Zapier"
            ].map((integration, index) => (
              <div key={index} className="bg-white rounded-lg p-6 text-center shadow-sm">
                <div className="text-lg font-medium text-gray-900">{integration}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-blue-600">
        <div className="max-w-4xl mx-auto text-center px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-white mb-4">
            Ready to Experience These Features?
          </h2>
          <p className="text-xl text-blue-100 mb-8">
            Start your free trial today and see how A3cend can transform your coaching practice.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/auth">
              <Button size="lg" variant="secondary">
                Start Free Trial
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
            <Button size="lg" variant="outline" className="text-white border-white hover:bg-white hover:text-blue-600">
              Schedule Demo
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <h3 className="text-lg font-semibold mb-4">A3cend</h3>
              <p className="text-gray-400">
                The complete coaching platform for professional coaches and organizations.
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Product</h4>
              <ul className="space-y-2 text-gray-400">
                <li><Link to="/public/features" className="hover:text-white">Features</Link></li>
                <li><Link to="/public/pricing" className="hover:text-white">Pricing</Link></li>
                <li><a href="#" className="hover:text-white">API</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Company</h4>
              <ul className="space-y-2 text-gray-400">
                <li><Link to="/public/about" className="hover:text-white">About</Link></li>
                <li><a href="#" className="hover:text-white">Blog</a></li>
                <li><a href="#" className="hover:text-white">Careers</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Support</h4>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#" className="hover:text-white">Help Center</a></li>
                <li><Link to="/public/contact" className="hover:text-white">Contact</Link></li>
                <li><a href="#" className="hover:text-white">Privacy</a></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-800 mt-8 pt-8 text-center text-gray-400">
            <p>&copy; 2025 A3cend. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default FeaturesPage;