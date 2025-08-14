import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Check, X, Star, ArrowRight, Users, Building, 
  Globe, Shield, Zap, BarChart3, Clock, Award
} from "lucide-react";
import { Link } from "react-router-dom";

const PricingPage = () => {
  const plans = [
    {
      name: "Starter",
      subtitle: "For New Coaches",
      price: "$49",
      period: "/month",
      annualPrice: "$39",
      description: "Perfect for coaches just starting their practice",
      popular: false,
      features: [
        "Up to 25 active clients",
        "Basic scheduling & calendar sync",
        "Session notes & progress tracking",
        "Client communication tools",
        "Basic reporting & analytics",
        "Payment processing (3% fee)",
        "Mobile app access",
        "Email support"
      ],
      limitations: [
        "Limited to 2 assessment types",
        "Basic customization options",
        "Standard email templates"
      ],
      cta: "Start Free Trial",
      ideal: "Solo coaches building their practice"
    },
    {
      name: "Professional",
      subtitle: "For Growing Practices",
      price: "$149",
      period: "/month",
      annualPrice: "$119",
      description: "Advanced features for established coaching practices",
      popular: true,
      features: [
        "Up to 100 active clients",
        "Advanced scheduling with automation",
        "360-degree assessment suite",
        "AI-powered coaching insights",
        "Custom development plans",
        "White-label client portal",
        "Payment processing (2.5% fee)",
        "Advanced analytics & ROI tracking",
        "Priority phone & email support",
        "Custom integrations",
        "Team collaboration tools"
      ],
      limitations: [
        "Limited coaching company features"
      ],
      cta: "Start Free Trial",
      ideal: "Established coaches and small coaching teams"
    },
    {
      name: "Enterprise",
      subtitle: "For Organizations",
      price: "Custom",
      period: "",
      annualPrice: "Contact us",
      description: "Complete solution for coaching companies and enterprises",
      popular: false,
      features: [
        "Unlimited clients & coaches",
        "Full assessment library",
        "AI-powered matching & recommendations",
        "Custom competency frameworks",
        "Multi-coach team management",
        "Advanced analytics & benchmarking",
        "White-label platform",
        "Payment processing (2% fee)",
        "SSO & enterprise integrations",
        "Dedicated success manager",
        "Custom training & onboarding",
        "SLA with 99.9% uptime guarantee"
      ],
      limitations: [],
      cta: "Contact Sales",
      ideal: "Large coaching companies and enterprise organizations"
    }
  ];

  const addOns = [
    {
      name: "Advanced AI Analytics",
      price: "$29/month",
      description: "Enhanced machine learning insights and predictive analytics for coaching optimization."
    },
    {
      name: "Custom Assessment Development",
      price: "$199/assessment",
      description: "Professional development of custom assessment tools tailored to your specific needs."
    },
    {
      name: "Coaching Certification Program",
      price: "$499/coach",
      description: "Comprehensive certification program to enhance coaching skills and platform expertise."
    },
    {
      name: "Implementation & Migration",
      price: "Starting at $2,500",
      description: "Professional setup, data migration, and team training to ensure smooth platform adoption."
    }
  ];

  const testimonials = [
    {
      quote: "The ROI from A3cend has been incredible. We've reduced coaching program costs by 40% while improving outcomes.",
      author: "Jennifer Martinez",
      role: "VP of Talent Development",
      company: "Global Financial Services",
      savings: "$250K annual savings"
    },
    {
      quote: "A3cend's enterprise features allowed us to scale our coaching program from 50 to 500 employees seamlessly.",
      author: "Dr. Robert Kim",
      role: "Chief Learning Officer", 
      company: "Technology Corporation",
      impact: "10x program scale"
    }
  ];

  const faqs = [
    {
      question: "What's included in the free trial?",
      answer: "All plans include a full 30-day free trial with access to all features. No credit card required to start."
    },
    {
      question: "Can I switch plans anytime?",
      answer: "Yes, you can upgrade or downgrade your plan at any time. Changes take effect at your next billing cycle."
    },
    {
      question: "What payment methods do you accept?",
      answer: "We accept all major credit cards, PayPal, and can arrange invoicing for enterprise customers."
    },
    {
      question: "Is there a setup fee?",
      answer: "No setup fees for Starter and Professional plans. Enterprise plans may include implementation services."
    },
    {
      question: "How does data migration work?",
      answer: "We provide free data migration assistance for Professional and Enterprise plans to ensure smooth transition."
    },
    {
      question: "What kind of support do you offer?",
      answer: "All plans include comprehensive support. Enterprise customers get dedicated success managers and priority support."
    }
  ];

  const benefits = [
    {
      icon: <Users className="h-8 w-8 text-[#04aac4]" />,
      title: "Proven Impact",
      description: "85% of coaches report improved client outcomes within 90 days"
    },
    {
      icon: <BarChart3 className="h-8 w-8 text-[#fa6793]" />,
      title: "Measurable ROI",
      description: "Average 320% ROI through improved coaching efficiency and client retention"
    },
    {
      icon: <Clock className="h-8 w-8 text-[#04aac4]" />,
      title: "Time Savings",
      description: "Coaches save 8+ hours per week on administrative tasks and session preparation"
    },
    {
      icon: <Award className="h-8 w-8 text-[#fa6793]" />,
      title: "Client Satisfaction", 
      description: "97% client satisfaction rate among coaches using A3cend platform"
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
                  <Link to="/public/pricing" className="text-[#04aac4] px-3 py-2 rounded-md text-sm font-medium">Pricing</Link>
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
            Transparent, Value-Driven Pricing
          </Badge>
          <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 mb-6">
            Invest in Your
            <span className="text-[#04aac4]"> Coaching Excellence</span>
          </h1>
          <p className="text-xl text-gray-600 mb-8">
            Choose the plan that fits your coaching practice. From solo coaches starting their journey 
            to enterprise organizations transforming their workforce - we have solutions that deliver 
            measurable results and exceptional ROI.
          </p>
          <div className="flex justify-center mb-8">
            <div className="bg-gray-100 p-1 rounded-lg">
              <div className="flex">
                <button className="px-6 py-3 rounded-md bg-white shadow-sm text-gray-900 font-medium transition-all">
                  Monthly
                </button>
                <button className="px-6 py-3 rounded-md text-gray-600 hover:text-gray-900 transition-all">
                  Annual (Save 25%)
                </button>
              </div>
            </div>
          </div>
          <p className="text-sm text-gray-500">
            All plans include 30-day free trial • No setup fees • Cancel anytime
          </p>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">
              Why Coaches Choose A3cend
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {benefits.map((benefit, index) => (
              <div key={index} className="text-center">
                <div className="flex justify-center mb-4">
                  {benefit.icon}
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">{benefit.title}</h3>
                <p className="text-sm text-gray-600">{benefit.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Plans */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {plans.map((plan, index) => (
              <Card key={index} className={`relative h-full ${plan.popular ? 'ring-2 ring-[#04aac4] shadow-lg' : ''}`}>
                {plan.popular && (
                  <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                    <Badge className="bg-[#04aac4] text-white">Most Popular</Badge>
                  </div>
                )}
                <CardHeader className="text-center pb-8">
                  <CardTitle className="text-2xl">{plan.name}</CardTitle>
                  <CardDescription className="text-gray-600">{plan.subtitle}</CardDescription>
                  <div className="mt-4">
                    <div className="flex items-baseline justify-center">
                      <span className="text-4xl font-bold text-gray-900">{plan.price}</span>
                      <span className="text-gray-600 ml-1">{plan.period}</span>
                    </div>
                    {plan.annualPrice !== plan.price && (
                      <div className="text-sm text-gray-500 mt-1">
                        {plan.annualPrice}/month billed annually
                      </div>
                    )}
                  </div>
                  <p className="text-sm text-gray-600 mt-4">{plan.description}</p>
                </CardHeader>
                <CardContent className="flex-1 flex flex-col">
                  <div className="flex-1">
                    <ul className="space-y-3 mb-6">
                      {plan.features.map((feature, idx) => (
                        <li key={idx} className="flex items-start space-x-3">
                          <Check className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                          <span className="text-sm text-gray-600">{feature}</span>
                        </li>
                      ))}
                      {plan.limitations.map((limitation, idx) => (
                        <li key={idx} className="flex items-start space-x-3">
                          <X className="h-5 w-5 text-gray-400 mt-0.5 flex-shrink-0" />
                          <span className="text-sm text-gray-400">{limitation}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="text-xs text-gray-500 mb-6 p-3 bg-gray-50 rounded">
                      <strong>Ideal for:</strong> {plan.ideal}
                    </div>
                  </div>
                  <Link to="/auth" className="w-full">
                    <Button 
                      className={`w-full ${plan.popular ? 'bg-[#04aac4] hover:bg-[#036a79]' : ''}`}
                      variant={plan.popular ? 'default' : 'outline'}
                    >
                      {plan.cta}
                      {plan.cta !== "Contact Sales" && <ArrowRight className="ml-2 h-4 w-4" />}
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Add-ons Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Enhance Your Plan
            </h2>
            <p className="text-lg text-gray-600">
              Additional services to maximize your coaching platform investment
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {addOns.map((addon, index) => (
              <Card key={index} className="h-full">
                <CardContent className="p-6">
                  <div className="flex justify-between items-start mb-3">
                    <h3 className="font-semibold text-lg">{addon.name}</h3>
                    <span className="text-[#04aac4] font-semibold">{addon.price}</span>
                  </div>
                  <p className="text-gray-600 text-sm">{addon.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Customer Success Stories */}
      <section className="py-20 bg-gradient-to-r from-[#04aac4] to-[#036a79]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-white mb-4">
              Real Results from Real Customers
            </h2>
            <p className="text-xl text-blue-100">
              See how A3cend delivers measurable ROI for coaching organizations
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {testimonials.map((testimonial, index) => (
              <Card key={index} className="bg-white/10 border-white/20">
                <CardContent className="p-6">
                  <div className="flex items-center space-x-1 mb-4">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                    ))}
                  </div>
                  <blockquote className="text-white mb-6">
                    "{testimonial.quote}"
                  </blockquote>
                  <div className="flex justify-between items-end">
                    <div>
                      <div className="font-semibold text-white">{testimonial.author}</div>
                      <div className="text-sm text-blue-100">{testimonial.role}</div>
                      <div className="text-sm text-blue-100">{testimonial.company}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-bold text-yellow-400">
                        {testimonial.savings || testimonial.impact}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Frequently Asked Questions
            </h2>
          </div>
          <div className="space-y-6">
            {faqs.map((faq, index) => (
              <Card key={index}>
                <CardContent className="p-6">
                  <h3 className="font-semibold text-lg mb-2">{faq.question}</h3>
                  <p className="text-gray-600">{faq.answer}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-20 bg-[#04aac4]">
        <div className="max-w-4xl mx-auto text-center px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-white mb-4">
            Ready to Transform Your Coaching Practice?
          </h2>
          <p className="text-xl text-blue-100 mb-8">
            Join thousands of coaches who trust A3cend to deliver exceptional results. 
            Start your free trial today and experience the difference.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/auth">
              <Button size="lg" variant="secondary" className="bg-white text-[#04aac4] hover:bg-gray-100">
                Start 30-Day Free Trial
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
            <Link to="/public/contact">
              <Button size="lg" variant="outline" className="text-white border-white hover:bg-white hover:text-[#04aac4]">
                Schedule Personal Demo
              </Button>
            </Link>
          </div>
          <p className="text-sm text-blue-100 mt-4">
            No credit card required • Full feature access • Cancel anytime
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
                Transforming coaching through intelligent technology and proven methodologies.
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

export default PricingPage;