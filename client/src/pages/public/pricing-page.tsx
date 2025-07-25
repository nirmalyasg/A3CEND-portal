import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Check, ArrowRight, Zap, Users, Building, Star } from "lucide-react";
import { Link } from "react-router-dom";

const PricingPage = () => {
  const plans = [
    {
      name: "Individual Coach",
      price: "$49",
      period: "per month",
      description: "Perfect for independent coaches starting their practice",
      badge: "Most Popular",
      features: [
        "Up to 50 active clients",
        "Unlimited coaching sessions",
        "Session notes and tracking",
        "Basic assessments",
        "Client portal access",
        "Calendar integration",
        "Email support",
        "Mobile app access",
        "Basic reporting",
        "Payment processing (2.9% + 30¢)"
      ],
      limitations: [],
      cta: "Start Free Trial",
      highlighted: true
    },
    {
      name: "Professional Coach",
      price: "$99",
      period: "per month",
      description: "For established coaches who need advanced features",
      badge: "Best Value",
      features: [
        "Up to 150 active clients",
        "Unlimited coaching sessions",
        "Advanced session templates",
        "360° assessments",
        "AI-powered insights",
        "Advanced analytics",
        "Custom branding",
        "Priority support",
        "Team collaboration",
        "Payment processing (2.9% + 30¢)",
        "API access",
        "Custom integrations"
      ],
      limitations: [],
      cta: "Start Free Trial",
      highlighted: false
    },
    {
      name: "Coaching Company",
      price: "$199",
      period: "per month",
      description: "For coaching organizations and teams",
      badge: "Team Solution",
      features: [
        "Unlimited clients",
        "Up to 10 coaches",
        "Team management dashboard",
        "Advanced reporting",
        "White-label options",
        "Enterprise assessments",
        "Custom workflows",
        "Dedicated support",
        "SLA guarantee",
        "Payment processing (2.9% + 30¢)",
        "Advanced API access",
        "Custom integrations",
        "Training & onboarding"
      ],
      limitations: [],
      cta: "Contact Sales",
      highlighted: false
    },
    {
      name: "Enterprise",
      price: "Custom",
      period: "pricing",
      description: "For large organizations with specific requirements",
      badge: "Custom Solution",
      features: [
        "Unlimited everything",
        "Unlimited coaches",
        "Custom implementation",
        "Advanced security",
        "SAML/SSO integration",
        "Custom branding",
        "Dedicated account manager",
        "24/7 priority support",
        "Custom SLA",
        "On-premise options",
        "Custom integrations",
        "Training programs",
        "Migration assistance"
      ],
      limitations: [],
      cta: "Contact Sales",
      highlighted: false
    }
  ];

  const faqs = [
    {
      question: "What's included in the free trial?",
      answer: "All plans include a 30-day free trial with full access to features. No credit card required to start."
    },
    {
      question: "Can I change plans anytime?",
      answer: "Yes, you can upgrade or downgrade your plan at any time. Changes take effect at your next billing cycle."
    },
    {
      question: "What payment methods do you accept?",
      answer: "We accept all major credit cards through Stripe. Enterprise plans can also pay via wire transfer or ACH."
    },
    {
      question: "Is there a setup fee?",
      answer: "No setup fees for Individual and Professional plans. Coaching Company and Enterprise plans include complimentary setup and onboarding."
    },
    {
      question: "Do you offer discounts for annual billing?",
      answer: "Yes! Save 20% when you pay annually. The discount is automatically applied at checkout."
    },
    {
      question: "What happens to my data if I cancel?",
      answer: "You can export all your data at any time. After cancellation, we retain your data for 90 days before permanent deletion."
    }
  ];

  const testimonials = [
    {
      name: "Sarah Johnson",
      role: "Executive Coach",
      company: "Leadership Solutions",
      quote: "A3cend has paid for itself many times over. I've increased my client capacity by 40% while spending less time on admin.",
      plan: "Professional Coach"
    },
    {
      name: "Michael Chen",
      role: "Coaching Director",
      company: "TechCorp Inc.",
      quote: "The ROI is incredible. We track everything now and can prove the impact of our coaching programs to leadership.",
      plan: "Enterprise"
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
                  <Link to="/public/pricing" className="text-blue-600 px-3 py-2 rounded-md text-sm font-medium">Pricing</Link>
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
        <div className="max-w-4xl mx-auto text-center">
          <Badge variant="secondary" className="mb-4">
            Simple, Transparent Pricing
          </Badge>
          <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 mb-6">
            Choose the Perfect Plan for
            <span className="text-blue-600"> Your Coaching Business</span>
          </h1>
          <p className="text-xl text-gray-600 mb-8">
            Start with a 30-day free trial. No credit card required. 
            Cancel anytime with no hidden fees.
          </p>
          <div className="flex items-center justify-center space-x-8 text-sm text-gray-500">
            <div className="flex items-center space-x-2">
              <Check className="h-4 w-4 text-green-500" />
              <span>30-day free trial</span>
            </div>
            <div className="flex items-center space-x-2">
              <Check className="h-4 w-4 text-green-500" />
              <span>No setup fees</span>
            </div>
            <div className="flex items-center space-x-2">
              <Check className="h-4 w-4 text-green-500" />
              <span>Cancel anytime</span>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Plans */}
      <section className="pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {plans.map((plan, index) => (
              <Card 
                key={index} 
                className={`h-full relative ${plan.highlighted ? 'ring-2 ring-blue-500 shadow-xl scale-105' : 'shadow-lg'}`}
              >
                {plan.badge && (
                  <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                    <Badge className={plan.highlighted ? 'bg-blue-600' : 'bg-gray-600'}>
                      {plan.badge}
                    </Badge>
                  </div>
                )}
                <CardHeader className="text-center pb-6">
                  <CardTitle className="text-xl font-bold">{plan.name}</CardTitle>
                  <div className="mt-4">
                    <span className="text-4xl font-bold text-gray-900">{plan.price}</span>
                    {plan.period && <span className="text-gray-500">/{plan.period}</span>}
                  </div>
                  <CardDescription className="mt-2">{plan.description}</CardDescription>
                </CardHeader>
                <CardContent className="flex-1">
                  <ul className="space-y-3 mb-6">
                    {plan.features.map((feature, featureIndex) => (
                      <li key={featureIndex} className="flex items-start space-x-2">
                        <Check className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                        <span className="text-sm text-gray-700">{feature}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-auto">
                    {plan.cta === "Contact Sales" ? (
                      <Link to="/public/contact">
                        <Button 
                          className="w-full" 
                          variant={plan.highlighted ? "default" : "outline"}
                        >
                          {plan.cta}
                        </Button>
                      </Link>
                    ) : (
                      <Link to="/auth">
                        <Button 
                          className="w-full" 
                          variant={plan.highlighted ? "default" : "outline"}
                        >
                          {plan.cta}
                          <ArrowRight className="ml-2 h-4 w-4" />
                        </Button>
                      </Link>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Annual Discount Banner */}
      <section className="py-12 bg-blue-600">
        <div className="max-w-4xl mx-auto text-center px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-center space-x-2 mb-4">
            <Zap className="h-6 w-6 text-yellow-300" />
            <h2 className="text-2xl font-bold text-white">Save 20% with Annual Billing</h2>
            <Zap className="h-6 w-6 text-yellow-300" />
          </div>
          <p className="text-blue-100 mb-6">
            Choose annual billing and save 20% on any plan. Plus get priority support and exclusive features.
          </p>
          <Link to="/auth">
            <Button size="lg" variant="secondary">
              Start Annual Trial
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
          </Link>
        </div>
      </section>

      {/* Customer Testimonials */}
      <section className="py-20 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              What Our Customers Say About Pricing
            </h2>
            <p className="text-lg text-gray-600">
              See how A3cend delivers value that far exceeds the investment
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {testimonials.map((testimonial, index) => (
              <Card key={index} className="h-full">
                <CardContent className="p-6">
                  <div className="flex items-center mb-4">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="h-5 w-5 fill-yellow-400 text-yellow-400" />
                    ))}
                    <Badge variant="outline" className="ml-3">{testimonial.plan}</Badge>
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

      {/* Feature Comparison */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Compare Plans & Features
            </h2>
            <p className="text-lg text-gray-600">
              All plans include core coaching features. See what makes each plan unique.
            </p>
          </div>
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <div className="grid grid-cols-5 gap-4 p-6 border-b border-gray-200 bg-gray-50">
              <div className="font-semibold text-gray-900">Features</div>
              <div className="text-center font-semibold text-gray-900">Individual</div>
              <div className="text-center font-semibold text-gray-900">Professional</div>
              <div className="text-center font-semibold text-gray-900">Company</div>
              <div className="text-center font-semibold text-gray-900">Enterprise</div>
            </div>
            {[
              ["Active Clients", "50", "150", "Unlimited", "Unlimited"],
              ["Team Coaches", "1", "1", "10", "Unlimited"],
              ["360° Assessments", "Basic", "Advanced", "Enterprise", "Custom"],
              ["AI Insights", "❌", "✅", "✅", "✅"],
              ["Custom Branding", "❌", "✅", "✅", "✅"],
              ["White Label", "❌", "❌", "✅", "✅"],
              ["API Access", "❌", "✅", "✅", "✅"],
              ["Dedicated Support", "❌", "❌", "✅", "✅"],
              ["SLA Guarantee", "❌", "❌", "✅", "✅"],
              ["Custom Integrations", "❌", "❌", "✅", "✅"]
            ].map((row, index) => (
              <div key={index} className="grid grid-cols-5 gap-4 p-4 border-b border-gray-100">
                <div className="font-medium text-gray-900">{row[0]}</div>
                <div className="text-center text-gray-600">{row[1]}</div>
                <div className="text-center text-gray-600">{row[2]}</div>
                <div className="text-center text-gray-600">{row[3]}</div>
                <div className="text-center text-gray-600">{row[4]}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Frequently Asked Questions
            </h2>
            <p className="text-lg text-gray-600">
              Everything you need to know about A3cend pricing
            </p>
          </div>
          <div className="space-y-8">
            {faqs.map((faq, index) => (
              <div key={index} className="bg-white rounded-lg p-6 shadow-sm">
                <h3 className="text-lg font-semibold text-gray-900 mb-3">{faq.question}</h3>
                <p className="text-gray-600">{faq.answer}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-20 bg-blue-600">
        <div className="max-w-4xl mx-auto text-center px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-white mb-4">
            Ready to Start Your Coaching Journey?
          </h2>
          <p className="text-xl text-blue-100 mb-8">
            Join thousands of coaches who trust A3cend to grow their business.
            Start your free trial today.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/auth">
              <Button size="lg" variant="secondary">
                Start Free Trial
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
            <Link to="/public/contact">
              <Button size="lg" variant="outline" className="text-white border-white hover:bg-white hover:text-blue-600">
                Contact Sales
              </Button>
            </Link>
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

export default PricingPage;