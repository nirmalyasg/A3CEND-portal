import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  ArrowRight, Users, Calendar, TrendingUp, BarChart3, Shield, Zap, 
  Play, Star, CheckCircle, Brain, Target, Lightbulb, Globe
} from "lucide-react";
import { Link } from "react-router-dom";

const LandingPage = () => {
  const features = [
    {
      icon: <Users className="h-8 w-8 text-[#04aac4]" />,
      title: "Client Relationship Management",
      description: "Comprehensive client profiles, progress tracking, and personalized development journeys that scale with your practice."
    },
    {
      icon: <Calendar className="h-8 w-8 text-[#fa6793]" />,
      title: "Intelligent Scheduling",
      description: "AI-powered scheduling that optimizes session timing, manages time zones, and integrates with your existing calendar systems."
    },
    {
      icon: <Brain className="h-8 w-8 text-[#04aac4]" />,
      title: "360° Assessment Suite",
      description: "Professional assessment tools that provide deep insights into competencies, skills gaps, and development opportunities."
    },
    {
      icon: <TrendingUp className="h-8 w-8 text-[#fa6793]" />,
      title: "Impact Analytics",
      description: "Measure coaching effectiveness with comprehensive analytics that demonstrate ROI and track client transformation."
    },
    {
      icon: <Target className="h-8 w-8 text-[#04aac4]" />,
      title: "Goal Tracking & SMART Goals",
      description: "Structured goal-setting framework with automatic progress monitoring and milestone celebrations."
    },
    {
      icon: <Shield className="h-8 w-8 text-[#fa6793]" />,
      title: "Enterprise Security",
      description: "Bank-grade security with GDPR compliance, secure client portals, and white-label customization options."
    }
  ];

  const benefits = [
    { percentage: "85%", description: "Higher client engagement rates through personalized coaching experiences" },
    { percentage: "72%", description: "Increase in coaching program completion rates" },
    { percentage: "3x", description: "Faster skill development with AI-powered personalization" },
    { percentage: "92%", description: "Improvement in coaching ROI measurement and reporting" }
  ];

  const testimonials = [
    {
      name: "Sarah Mitchell",
      role: "Executive Coach & Leadership Consultant",
      company: "Peak Performance Coaching",
      quote: "A3cend has revolutionized my practice. The AI-powered insights help me identify client patterns I would have missed, and the assessment suite provides depth that transforms conversations.",
      image: "https://images.unsplash.com/photo-1494790108755-2616b612b93c?w=150&h=150&fit=crop&crop=face"
    },
    {
      name: "Dr. Michael Rodriguez",
      role: "Chief Learning Officer",
      company: "Global Tech Solutions",
      quote: "We've scaled our executive coaching program to 500+ leaders using A3cend. The platform's analytics help us demonstrate measurable impact to our board and justify our coaching investment.",
      image: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop&crop=face"
    },
    {
      name: "Jennifer Park",
      role: "Career Development Coach",
      company: "Future Leaders Institute",
      quote: "The 360-degree assessment tools and personalized development planning have made my coaching sessions incredibly more effective. My clients see tangible results faster than ever before.",
      image: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&h=150&fit=crop&crop=face"
    }
  ];

  const solutions = [
    {
      title: "Professional Coaches",
      description: "Streamline your independent coaching practice",
      features: ["Client management", "Session tracking", "Payment processing", "Performance analytics"],
      cta: "Start Coaching",
      gradient: "from-[#04aac4] to-[#036a79]"
    },
    {
      title: "Coaching Companies", 
      description: "Scale your coaching business with team management",
      features: ["Multi-coach dashboards", "Client assignment", "Revenue tracking", "Team analytics"],
      cta: "Scale Your Business",
      gradient: "from-[#fa6793] to-[#e91e63]"
    },
    {
      title: "Enterprise Organizations",
      description: "Transform your workforce with comprehensive coaching",
      features: ["Employee development", "Leadership coaching", "Skills assessment", "ROI measurement"],
      cta: "Transform Workforce",
      gradient: "from-[#04aac4] to-[#fa6793]"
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
                  <Link to="/public/features" className="text-gray-600 hover:text-gray-900 px-3 py-2 rounded-md text-sm font-medium">Features</Link>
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
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <Badge variant="secondary" className="mb-4">
              Trusted by 500+ Coaches Worldwide
            </Badge>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-gray-900 leading-tight mb-6">
              Transforming Lives
              <span className="text-[#04aac4]"> One Coach at a Time</span>
            </h1>
            <p className="text-xl text-gray-600 mb-8 max-w-4xl mx-auto">
              A3cend is the world's leading AI-powered coaching platform. Combining intelligent 
              technology with comprehensive assessment tools, we enable scalable, measurable 
              coaching that drives real professional growth and organizational transformation.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center mb-8">
              <Link to="/auth">
                <Button size="lg" className="bg-[#04aac4] hover:bg-[#036a79] text-white">
                  Start Your Journey
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
              <Button variant="outline" size="lg" className="border-[#04aac4] text-[#04aac4] hover:bg-[#04aac4] hover:text-white">
                Watch Platform Demo
                <Play className="ml-2 h-5 w-5" />
              </Button>
            </div>
            <p className="text-sm text-gray-500">
              No credit card required • 30-day free trial • Cancel anytime
            </p>
          </div>

          {/* Trust Indicators */}
          <div className="text-center mb-16">
            <p className="text-gray-500 mb-8">Trusted by leading organizations worldwide</p>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-8 items-center opacity-60">
              <div className="h-12 bg-gray-200 rounded flex items-center justify-center text-gray-500 text-xs font-medium">MICROSOFT</div>
              <div className="h-12 bg-gray-200 rounded flex items-center justify-center text-gray-500 text-xs font-medium">GOOGLE</div>
              <div className="h-12 bg-gray-200 rounded flex items-center justify-center text-gray-500 text-xs font-medium">SALESFORCE</div>
              <div className="h-12 bg-gray-200 rounded flex items-center justify-center text-gray-500 text-xs font-medium">DELOITTE</div>
              <div className="h-12 bg-gray-200 rounded flex items-center justify-center text-gray-500 text-xs font-medium">ACCENTURE</div>
            </div>
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-20 bg-gradient-to-r from-[#04aac4] to-[#036a79]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-white mb-4">
              Why Choose Digital Coaching?
            </h2>
            <p className="text-xl text-blue-100 max-w-3xl mx-auto">
              Digital coaching platforms deliver measurable results and scalable impact. 
              Our data shows the transformative power of technology-enabled coaching.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {benefits.map((benefit, index) => (
              <div key={index} className="text-center">
                <div className="text-4xl lg:text-5xl font-bold text-white mb-4">
                  {benefit.percentage}
                </div>
                <div className="text-blue-100 text-sm leading-relaxed">
                  {benefit.description}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Our Approach Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              What A3cend is All About
            </h2>
            <p className="text-lg text-gray-600 max-w-3xl mx-auto">
              We are the only platform to offer a combination of AI-powered coaching software, 
              comprehensive assessment tools, and professional services - making us a complete 
              solution that reduces workload and maximizes coaching impact.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <Card className="h-full hover:shadow-lg transition-shadow">
              <CardHeader className="text-center">
                <div className="w-16 h-16 bg-[#04aac4]/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Brain className="h-8 w-8 text-[#04aac4]" />
                </div>
                <CardTitle className="text-xl">AI-Powered Platform</CardTitle>
              </CardHeader>
              <CardContent className="text-center">
                <CardDescription className="mb-4">
                  Our intelligent coaching platform provides the ideal infrastructure for 
                  completely digital, interactive coaching experiences with real-time progress tracking.
                </CardDescription>
                <Link to="/public/features">
                  <Button variant="outline" className="border-[#04aac4] text-[#04aac4] hover:bg-[#04aac4] hover:text-white">
                    Learn More
                  </Button>
                </Link>
              </CardContent>
            </Card>

            <Card className="h-full hover:shadow-lg transition-shadow border-[#fa6793]/20">
              <CardHeader className="text-center">
                <div className="w-16 h-16 bg-[#fa6793]/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <BarChart3 className="h-8 w-8 text-[#fa6793]" />
                </div>
                <CardTitle className="text-xl">Assessment Library</CardTitle>
              </CardHeader>
              <CardContent className="text-center">
                <CardDescription className="mb-4">
                  Our comprehensive assessment suite provides 360-degree evaluations, competency 
                  frameworks, and personalized development recommendations you can adapt to your needs.
                </CardDescription>
                <Link to="/public/features">
                  <Button variant="outline" className="border-[#fa6793] text-[#fa6793] hover:bg-[#fa6793] hover:text-white">
                    Explore Assessments
                  </Button>
                </Link>
              </CardContent>
            </Card>

            <Card className="h-full hover:shadow-lg transition-shadow border-[#04aac4]/20">
              <CardHeader className="text-center">
                <div className="w-16 h-16 bg-[#04aac4]/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Users className="h-8 w-8 text-[#04aac4]" />
                </div>
                <CardTitle className="text-xl">Professional Services</CardTitle>
              </CardHeader>
              <CardContent className="text-center">
                <CardDescription className="mb-4">
                  Our service portfolio includes coach training, client onboarding, dedicated 
                  support, and comprehensive impact reporting to maximize your coaching success.
                </CardDescription>
                <Link to="/public/contact">
                  <Button variant="outline" className="border-[#04aac4] text-[#04aac4] hover:bg-[#04aac4] hover:text-white">
                    Get Support
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Comprehensive Coaching Features
            </h2>
            <p className="text-lg text-gray-600">
              Everything you need to deliver exceptional coaching experiences
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <Card key={index} className="h-full hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="flex items-center space-x-3">
                    {feature.icon}
                    <CardTitle className="text-lg">{feature.title}</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <CardDescription>{feature.description}</CardDescription>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Solutions Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              The Right Solution for Every Challenge
            </h2>
            <p className="text-lg text-gray-600">
              Our platform adapts to your unique coaching needs and business model
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {solutions.map((solution, index) => (
              <Card key={index} className="h-full overflow-hidden">
                <div className={`h-2 bg-gradient-to-r ${solution.gradient}`}></div>
                <CardHeader>
                  <CardTitle className="text-xl">{solution.title}</CardTitle>
                  <CardDescription className="text-gray-600">{solution.description}</CardDescription>
                </CardHeader>
                <CardContent className="flex-1 flex flex-col">
                  <ul className="space-y-2 mb-6 flex-1">
                    {solution.features.map((feature, idx) => (
                      <li key={idx} className="flex items-center space-x-2">
                        <CheckCircle className="h-4 w-4 text-green-500" />
                        <span className="text-sm text-gray-600">{feature}</span>
                      </li>
                    ))}
                  </ul>
                  <Link to="/auth">
                    <Button className="w-full bg-[#04aac4] hover:bg-[#036a79]">
                      {solution.cta}
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              What Our Clients Say
            </h2>
            <p className="text-lg text-gray-600">
              Real results from real coaches using A3cend
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {testimonials.map((testimonial, index) => (
              <Card key={index} className="h-full">
                <CardContent className="p-6">
                  <div className="flex items-center space-x-1 mb-4">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                    ))}
                  </div>
                  <blockquote className="text-gray-600 mb-6">
                    "{testimonial.quote}"
                  </blockquote>
                  <div className="flex items-center space-x-3">
                    <img 
                      src={testimonial.image} 
                      alt={testimonial.name}
                      className="w-12 h-12 rounded-full object-cover"
                    />
                    <div>
                      <div className="font-semibold text-gray-900">{testimonial.name}</div>
                      <div className="text-sm text-gray-500">{testimonial.role}</div>
                      <div className="text-sm text-gray-500">{testimonial.company}</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-r from-[#04aac4] to-[#036a79]">
        <div className="max-w-4xl mx-auto text-center px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-white mb-4">
            Ready to Transform Your Coaching Practice?
          </h2>
          <p className="text-xl text-blue-100 mb-8">
            Join thousands of coaches who are already using A3cend to deliver exceptional 
            results and scale their impact. Start your free trial today.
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
                Schedule Demo
              </Button>
            </Link>
          </div>
          <p className="text-sm text-blue-100 mt-4">
            30-day free trial • No setup fees • Cancel anytime
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <h3 className="text-lg font-semibold mb-4">A3cend</h3>
              <p className="text-gray-400 mb-4">
                The world's leading AI-powered coaching platform for professional 
                coaches and organizations.
              </p>
              <div className="flex space-x-4">
                <Globe className="h-5 w-5 text-gray-400" />
                <span className="text-gray-400 text-sm">Global Platform</span>
              </div>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Product</h4>
              <ul className="space-y-2 text-gray-400">
                <li><Link to="/public/features" className="hover:text-white">Features</Link></li>
                <li><Link to="/public/pricing" className="hover:text-white">Pricing</Link></li>
                <li><a href="#" className="hover:text-white">API</a></li>
                <li><a href="#" className="hover:text-white">Integrations</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Company</h4>
              <ul className="space-y-2 text-gray-400">
                <li><Link to="/public/about" className="hover:text-white">About</Link></li>
                <li><a href="#" className="hover:text-white">Blog</a></li>
                <li><a href="#" className="hover:text-white">Careers</a></li>
                <li><a href="#" className="hover:text-white">Press</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Support</h4>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#" className="hover:text-white">Help Center</a></li>
                <li><Link to="/public/contact" className="hover:text-white">Contact</Link></li>
                <li><a href="#" className="hover:text-white">Privacy</a></li>
                <li><a href="#" className="hover:text-white">Terms</a></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-800 mt-8 pt-8 text-center text-gray-400">
            <p>&copy; 2025 A3cend. All rights reserved. Transforming lives through coaching excellence.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;