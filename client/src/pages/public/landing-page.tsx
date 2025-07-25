import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, ArrowRight, Star, Users, Calendar, TrendingUp, Shield, Zap, BarChart3 } from "lucide-react";
import { Link } from "react-router-dom";

const LandingPage = () => {
  const features = [
    {
      icon: <Users className="h-6 w-6 text-blue-600" />,
      title: "Complete Client Management",
      description: "Manage all your coaching clients, track progress, and deliver exceptional results in one unified platform."
    },
    {
      icon: <Calendar className="h-6 w-6 text-green-600" />,
      title: "Smart Scheduling",
      description: "Automated scheduling with calendar integration, time zone detection, and smart reminders for seamless booking."
    },
    {
      icon: <TrendingUp className="h-6 w-6 text-purple-600" />,
      title: "Growth Analytics",
      description: "Track client progress, measure engagement, and demonstrate your coaching impact with comprehensive analytics."
    },
    {
      icon: <BarChart3 className="h-6 w-6 text-orange-600" />,
      title: "360° Assessments",
      description: "Comprehensive assessment tools to identify development areas and create personalized coaching plans."
    },
    {
      icon: <Shield className="h-6 w-6 text-red-600" />,
      title: "Secure & Professional",
      description: "Enterprise-grade security with professional client portals and white-label customization options."
    },
    {
      icon: <Zap className="h-6 w-6 text-yellow-600" />,
      title: "AI-Powered Insights",
      description: "Leverage AI to generate coaching insights, track competencies, and personalize development paths."
    }
  ];

  const testimonials = [
    {
      name: "Sarah Johnson",
      role: "Executive Coach",
      company: "Leadership Solutions",
      quote: "A3cend has transformed how I deliver coaching. My clients are more engaged and I can track their progress like never before.",
      rating: 5
    },
    {
      name: "Michael Chen",
      role: "HR Director",
      company: "TechCorp Inc.",
      quote: "We've scaled our coaching program to 500+ employees using A3cend. The analytics help us prove ROI to leadership.",
      rating: 5
    },
    {
      name: "Lisa Rodriguez",
      role: "Career Coach",
      company: "Growth Partners",
      quote: "The assessment tools and development planning features have made my coaching sessions incredibly more effective.",
      rating: 5
    }
  ];

  const stats = [
    { number: "10,000+", label: "Coaching Hours Delivered" },
    { number: "500+", label: "Active Coaches" },
    { number: "5,000+", label: "Successful Assessments" },
    { number: "98%", label: "Client Satisfaction" }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Navigation */}
      <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <h1 className="text-2xl font-bold text-gray-900">A3cend</h1>
              </div>
              <div className="hidden md:block">
                <div className="ml-10 flex items-baseline space-x-4">
                  <a href="#features" className="text-gray-600 hover:text-gray-900 px-3 py-2 rounded-md text-sm font-medium">Features</a>
                  <a href="#pricing" className="text-gray-600 hover:text-gray-900 px-3 py-2 rounded-md text-sm font-medium">Pricing</a>
                  <a href="#testimonials" className="text-gray-600 hover:text-gray-900 px-3 py-2 rounded-md text-sm font-medium">Testimonials</a>
                  <a href="#contact" className="text-gray-600 hover:text-gray-900 px-3 py-2 rounded-md text-sm font-medium">Contact</a>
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
      <section className="relative py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center">
            <Badge variant="secondary" className="mb-4">
              Trusted by 500+ Coaches Worldwide
            </Badge>
            <h1 className="text-4xl sm:text-6xl font-bold text-gray-900 mb-6">
              Transform Your
              <span className="text-blue-600"> Coaching Business</span>
            </h1>
            <p className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto">
              The complete platform for professional coaches and coaching companies. 
              Manage clients, deliver assessments, track progress, and scale your impact with AI-powered insights.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/auth">
                <Button size="lg" className="w-full sm:w-auto">
                  Start Free Trial
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
              <Button size="lg" variant="outline" className="w-full sm:w-auto">
                Watch Demo
              </Button>
            </div>
            <p className="text-sm text-gray-500 mt-4">
              No credit card required • 30-day free trial • Cancel anytime
            </p>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="bg-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat, index) => (
              <div key={index} className="text-center">
                <div className="text-3xl font-bold text-blue-600 mb-2">{stat.number}</div>
                <div className="text-gray-600">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Everything You Need to Scale Your Coaching
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              From individual coaches to enterprise coaching programs, A3cend provides all the tools 
              you need to deliver exceptional coaching experiences and measurable results.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <Card key={index} className="h-full hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="flex items-center space-x-2">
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
      </section>

      {/* Benefits Section */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-3xl font-bold text-gray-900 mb-6">
                Why Coaches Choose A3cend
              </h2>
              <div className="space-y-4">
                <div className="flex items-start space-x-3">
                  <CheckCircle className="h-6 w-6 text-green-500 mt-0.5" />
                  <div>
                    <h3 className="font-semibold text-gray-900">Save Time with Automation</h3>
                    <p className="text-gray-600">Automate scheduling, reminders, and follow-ups so you can focus on coaching.</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <CheckCircle className="h-6 w-6 text-green-500 mt-0.5" />
                  <div>
                    <h3 className="font-semibold text-gray-900">Demonstrate Your Impact</h3>
                    <p className="text-gray-600">Show clients their progress with detailed analytics and assessment reports.</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <CheckCircle className="h-6 w-6 text-green-500 mt-0.5" />
                  <div>
                    <h3 className="font-semibold text-gray-900">Scale Your Business</h3>
                    <p className="text-gray-600">Manage more clients efficiently with streamlined workflows and team collaboration.</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <CheckCircle className="h-6 w-6 text-green-500 mt-0.5" />
                  <div>
                    <h3 className="font-semibold text-gray-900">Professional Client Experience</h3>
                    <p className="text-gray-600">Deliver a polished, professional experience that builds trust and credibility.</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg p-8 text-white">
              <h3 className="text-2xl font-bold mb-4">Ready to Transform Your Coaching?</h3>
              <p className="mb-6">Join hundreds of coaches who have already scaled their business with A3cend.</p>
              <ul className="space-y-2 mb-6">
                <li className="flex items-center space-x-2">
                  <CheckCircle className="h-5 w-5" />
                  <span>30-day free trial</span>
                </li>
                <li className="flex items-center space-x-2">
                  <CheckCircle className="h-5 w-5" />
                  <span>No setup fees</span>
                </li>
                <li className="flex items-center space-x-2">
                  <CheckCircle className="h-5 w-5" />
                  <span>Cancel anytime</span>
                </li>
              </ul>
              <Link to="/auth">
                <Button variant="secondary" size="lg" className="w-full">
                  Start Your Free Trial
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section id="testimonials" className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Loved by Coaches Worldwide
            </h2>
            <p className="text-xl text-gray-600">
              See what professional coaches are saying about A3cend
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {testimonials.map((testimonial, index) => (
              <Card key={index} className="h-full">
                <CardContent className="p-6">
                  <div className="flex items-center mb-4">
                    {[...Array(testimonial.rating)].map((_, i) => (
                      <Star key={i} className="h-5 w-5 fill-yellow-400 text-yellow-400" />
                    ))}
                  </div>
                  <p className="text-gray-600 mb-4 italic">
                    "{testimonial.quote}"
                  </p>
                  <div>
                    <div className="font-semibold text-gray-900">{testimonial.name}</div>
                    <div className="text-sm text-gray-500">{testimonial.role}</div>
                    <div className="text-sm text-gray-500">{testimonial.company}</div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-blue-600">
        <div className="max-w-4xl mx-auto text-center px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-white mb-4">
            Ready to Elevate Your Coaching Practice?
          </h2>
          <p className="text-xl text-blue-100 mb-8">
            Join thousands of coaches who trust A3cend to deliver exceptional results for their clients.
          </p>
          <Link to="/auth">
            <Button size="lg" variant="secondary">
              Start Your Free Trial Today
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
          </Link>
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
                <li><a href="#features" className="hover:text-white">Features</a></li>
                <li><a href="#pricing" className="hover:text-white">Pricing</a></li>
                <li><a href="#" className="hover:text-white">API</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Company</h4>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#" className="hover:text-white">About</a></li>
                <li><a href="#" className="hover:text-white">Blog</a></li>
                <li><a href="#" className="hover:text-white">Careers</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Support</h4>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#" className="hover:text-white">Help Center</a></li>
                <li><a href="#contact" className="hover:text-white">Contact</a></li>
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

export default LandingPage;