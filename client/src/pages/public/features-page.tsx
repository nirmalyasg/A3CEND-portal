import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Users, Calendar, TrendingUp, BarChart3, Shield, Zap, 
  Brain, Target, Lightbulb, Globe, ArrowRight, CheckCircle,
  CreditCard, FileText, Video, MessageSquare, Settings,
  Clock, Star, Award, Smartphone, Monitor, Database,
  Lock, Workflow, PieChart, LineChart
} from "lucide-react";
import { Link } from "react-router-dom";

const FeaturesPage = () => {
  const featureCategories = [
    {
      id: "client-management",
      title: "Client Management",
      description: "Complete client lifecycle management",
      icon: <Users className="h-6 w-6 text-[#04aac4]" />,
      features: [
        {
          title: "360° Client Profiles",
          description: "Comprehensive client profiles with detailed personal information, goals, preferences, and interaction history.",
          icon: <Users className="h-5 w-5" />
        },
        {
          title: "Progress Tracking",
          description: "Visual progress tracking with goal completion rates, milestone achievements, and development timelines.",
          icon: <TrendingUp className="h-5 w-5" />
        },
        {
          title: "Session History",
          description: "Complete session documentation with notes, action items, recordings, and outcome tracking.",
          icon: <FileText className="h-5 w-5" />
        },
        {
          title: "Communication Hub",
          description: "Secure messaging, document sharing, and automated reminders to keep clients engaged.",
          icon: <MessageSquare className="h-5 w-5" />
        }
      ]
    },
    {
      id: "scheduling",
      title: "Smart Scheduling",
      description: "AI-powered scheduling and calendar management",
      icon: <Calendar className="h-6 w-6 text-[#fa6793]" />,
      features: [
        {
          title: "Intelligent Calendar Sync",
          description: "Two-way calendar integration with Google, Outlook, and Apple Calendar for seamless scheduling.",
          icon: <Calendar className="h-5 w-5" />
        },
        {
          title: "Time Zone Intelligence",
          description: "Automatic time zone detection and conversion for global coaching relationships.",
          icon: <Globe className="h-5 w-5" />
        },
        {
          title: "Availability Management",
          description: "Flexible availability settings with buffer times, break scheduling, and recurring availability patterns.",
          icon: <Clock className="h-5 w-5" />
        },
        {
          title: "Automated Reminders",
          description: "Smart reminder system with email and SMS notifications for both coaches and clients.",
          icon: <Zap className="h-5 w-5" />
        }
      ]
    },
    {
      id: "assessments",
      title: "Assessment Suite",
      description: "Comprehensive assessment and evaluation tools",
      icon: <BarChart3 className="h-6 w-6 text-[#04aac4]" />,
      features: [
        {
          title: "360-Degree Assessments",
          description: "Multi-rater assessments collecting feedback from peers, managers, direct reports, and self-evaluations.",
          icon: <BarChart3 className="h-5 w-5" />
        },
        {
          title: "Competency Frameworks",
          description: "Pre-built competency models and custom framework creation for targeted skill development.",
          icon: <Target className="h-5 w-5" />
        },
        {
          title: "AI-Powered Analysis",
          description: "Machine learning algorithms that identify patterns, blind spots, and development opportunities.",
          icon: <Brain className="h-5 w-5" />
        },
        {
          title: "Development Planning",
          description: "Automated generation of personalized development plans based on assessment results.",
          icon: <Workflow className="h-5 w-5" />
        }
      ]
    },
    {
      id: "analytics",
      title: "Analytics & Reporting",
      description: "Comprehensive insights and performance metrics",
      icon: <PieChart className="h-6 w-6 text-[#fa6793]" />,
      features: [
        {
          title: "Coaching Impact Dashboard",
          description: "Real-time dashboards showing client progress, engagement rates, and coaching effectiveness metrics.",
          icon: <PieChart className="h-5 w-5" />
        },
        {
          title: "ROI Measurement",
          description: "Financial impact tracking with before/after comparisons and coaching program ROI calculations.",
          icon: <LineChart className="h-5 w-5" />
        },
        {
          title: "Custom Reports",
          description: "Flexible reporting tools with custom metrics, white-label options, and automated report generation.",
          icon: <FileText className="h-5 w-5" />
        },
        {
          title: "Predictive Analytics",
          description: "AI-driven insights predicting client success rates and recommending coaching interventions.",
          icon: <Brain className="h-5 w-5" />
        }
      ]
    },
    {
      id: "business",
      title: "Business Management",
      description: "Complete business operations and growth tools",
      icon: <CreditCard className="h-6 w-6 text-[#04aac4]" />,
      features: [
        {
          title: "Payment Processing",
          description: "Integrated payment solutions with multiple gateways, subscription management, and automated invoicing.",
          icon: <CreditCard className="h-5 w-5" />
        },
        {
          title: "Invoice Management",
          description: "Professional invoice generation, payment tracking, and financial reporting for your coaching business.",
          icon: <FileText className="h-5 w-5" />
        },
        {
          title: "Client Portal",
          description: "Branded client portals with session materials, progress tracking, and direct communication tools.",
          icon: <Monitor className="h-5 w-5" />
        },
        {
          title: "Marketing Tools",
          description: "Lead generation tools, coaching packages, and client acquisition features to grow your practice.",
          icon: <TrendingUp className="h-5 w-5" />
        }
      ]
    },
    {
      id: "security",
      title: "Security & Compliance",
      description: "Enterprise-grade security and privacy protection",
      icon: <Shield className="h-6 w-6 text-[#fa6793]" />,
      features: [
        {
          title: "Data Encryption",
          description: "End-to-end encryption for all client data, communications, and sensitive information.",
          icon: <Lock className="h-5 w-5" />
        },
        {
          title: "GDPR Compliance",
          description: "Full GDPR compliance with data protection controls, consent management, and audit trails.",
          icon: <Shield className="h-5 w-5" />
        },
        {
          title: "Secure Backup",
          description: "Automated backups with multiple redundancy levels and disaster recovery protocols.",
          icon: <Database className="h-5 w-5" />
        },
        {
          title: "Access Controls",
          description: "Role-based permissions, multi-factor authentication, and session management for maximum security.",
          icon: <Settings className="h-5 w-5" />
        }
      ]
    }
  ];

  const platformBenefits = [
    {
      title: "Cross-Platform Access",
      description: "Native apps for iOS, Android, and web with seamless synchronization across all devices.",
      icon: <Smartphone className="h-8 w-8 text-[#04aac4]" />
    },
    {
      title: "API & Integrations",
      description: "Robust API and pre-built integrations with popular business tools and platforms.",
      icon: <Settings className="h-8 w-8 text-[#fa6793]" />
    },
    {
      title: "White-Label Options",
      description: "Complete customization options to match your brand identity and business requirements.",
      icon: <Award className="h-8 w-8 text-[#04aac4]" />
    }
  ];

  const testimonials = [
    {
      quote: "The assessment suite has transformed how I understand my clients. The AI insights reveal patterns I would never have noticed manually.",
      author: "Dr. Sarah Williams",
      role: "Executive Coach",
      rating: 5
    },
    {
      quote: "A3cend's scheduling intelligence has eliminated double-bookings and time zone confusion. My clients love the seamless booking experience.",
      author: "Michael Chen",
      role: "Leadership Development Coach", 
      rating: 5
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
                  <Link to="/public/features" className="text-[#04aac4] px-3 py-2 rounded-md text-sm font-medium">Features</Link>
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
                <Button className="bg-[#04aac4] hover:bg-[#036a79]">Get Started</Button>
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto text-center">
          <Badge variant="secondary" className="mb-4">
            Complete Feature Suite
          </Badge>
          <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 mb-6">
            Everything You Need to
            <span className="text-[#04aac4]"> Excel in Coaching</span>
          </h1>
          <p className="text-xl text-gray-600 mb-8">
            From AI-powered assessments to intelligent scheduling, A3cend provides 
            a comprehensive suite of tools designed specifically for professional coaches 
            and coaching organizations.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/auth">
              <Button size="lg" className="bg-[#04aac4] hover:bg-[#036a79]">
                Try All Features Free
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
            <Button variant="outline" size="lg" className="border-[#04aac4] text-[#04aac4] hover:bg-[#04aac4] hover:text-white">
              Schedule Live Demo
            </Button>
          </div>
        </div>
      </section>

      {/* Feature Categories */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Tabs defaultValue="client-management" className="w-full">
            <TabsList className="grid w-full grid-cols-3 lg:grid-cols-6 mb-12">
              {featureCategories.map((category) => (
                <TabsTrigger key={category.id} value={category.id} className="flex flex-col items-center p-4">
                  {category.icon}
                  <span className="text-xs mt-1 hidden lg:block">{category.title}</span>
                </TabsTrigger>
              ))}
            </TabsList>

            {featureCategories.map((category) => (
              <TabsContent key={category.id} value={category.id}>
                <div className="text-center mb-12">
                  <h2 className="text-3xl font-bold text-gray-900 mb-4">{category.title}</h2>
                  <p className="text-lg text-gray-600">{category.description}</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {category.features.map((feature, index) => (
                    <Card key={index} className="h-full hover:shadow-lg transition-shadow">
                      <CardHeader>
                        <div className="flex items-center space-x-3">
                          <div className="p-2 bg-[#04aac4]/10 rounded-lg">
                            {feature.icon}
                          </div>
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
              </TabsContent>
            ))}
          </Tabs>
        </div>
      </section>

      {/* Platform Benefits */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Built for Modern Coaching
            </h2>
            <p className="text-lg text-gray-600">
              A3cend adapts to your workflow, not the other way around
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {platformBenefits.map((benefit, index) => (
              <Card key={index} className="text-center h-full hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="flex justify-center mb-4">
                    {benefit.icon}
                  </div>
                  <CardTitle className="text-xl">{benefit.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-gray-600">
                    {benefit.description}
                  </CardDescription>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Feature Highlights */}
      <section className="py-20 bg-gradient-to-r from-[#04aac4] to-[#036a79]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-white mb-4">
              Why A3cend Stands Apart
            </h2>
            <p className="text-xl text-blue-100">
              The only platform that combines AI intelligence with coaching expertise
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <Brain className="h-8 w-8 text-white" />
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">AI-Powered Insights</h3>
              <p className="text-blue-100">
                Machine learning algorithms analyze coaching patterns and provide 
                personalized recommendations for both coaches and clients.
              </p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <Target className="h-8 w-8 text-white" />
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">Coaching-Specific Design</h3>
              <p className="text-blue-100">
                Every feature is designed specifically for coaching workflows, 
                from session documentation to outcome measurement.
              </p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <TrendingUp className="h-8 w-8 text-white" />
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">Measurable Results</h3>
              <p className="text-blue-100">
                Comprehensive analytics that demonstrate coaching impact and 
                help you continuously improve your practice.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Loved by Professional Coaches
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {testimonials.map((testimonial, index) => (
              <Card key={index} className="h-full">
                <CardContent className="p-6">
                  <div className="flex items-center space-x-1 mb-4">
                    {[...Array(testimonial.rating)].map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                    ))}
                  </div>
                  <blockquote className="text-gray-600 mb-4">
                    "{testimonial.quote}"
                  </blockquote>
                  <div>
                    <div className="font-semibold text-gray-900">{testimonial.author}</div>
                    <div className="text-sm text-gray-500">{testimonial.role}</div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-[#04aac4]">
        <div className="max-w-4xl mx-auto text-center px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-white mb-4">
            Experience All Features Risk-Free
          </h2>
          <p className="text-xl text-blue-100 mb-8">
            Start your 30-day free trial and discover how A3cend can transform 
            your coaching practice with intelligent technology.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/auth">
              <Button size="lg" variant="secondary" className="bg-white text-[#04aac4] hover:bg-gray-100">
                Start Free Trial
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
            <Link to="/public/contact">
              <Button size="lg" variant="outline" className="text-white border-white hover:bg-white hover:text-[#04aac4]">
                Get Personal Demo
              </Button>
            </Link>
          </div>
          <p className="text-sm text-blue-100 mt-4">
            No credit card required • Full access to all features • Cancel anytime
          </p>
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