import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  ArrowRight, Mail, Phone, MapPin, Clock, MessageCircle, 
  Users, Building, Zap, Calendar, CheckCircle, Globe
} from "lucide-react";
import { Link } from "react-router-dom";
import { useState } from "react";

const ContactPage = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    company: '',
    role: '',
    inquiry: '',
    message: ''
  });

  const contactMethods = [
    {
      icon: <Mail className="h-8 w-8 text-[#04aac4]" />,
      title: "Learning Support",
      description: "Get help with platform features and implementation",
      contact: "support@a3cend.com",
      availability: "24/7 response within 4 hours"
    },
    {
      icon: <Phone className="h-8 w-8 text-[#fa6793]" />,
      title: "Sales & Implementation",
      description: "Speak with our learning solutions specialists",
      contact: "+1 (555) 123-4567",
      availability: "Mon-Fri, 9AM-6PM EST"
    },
    {
      icon: <MessageCircle className="h-8 w-8 text-[#04aac4]" />,
      title: "Live Chat",
      description: "Instant support for platform users",
      contact: "Available in platform",
      availability: "24/7 for subscribers"
    },
    {
      icon: <Calendar className="h-8 w-8 text-[#fa6793]" />,
      title: "Platform Demo",
      description: "See A3cend LMS in action with a guided tour",
      contact: "45-minute sessions",
      availability: "Flexible scheduling"
    }
  ];

  const offices = [
    {
      city: "San Francisco",
      address: "123 Innovation Drive, Suite 400\nSan Francisco, CA 94105",
      role: "Global Headquarters",
      timezone: "Pacific Time"
    },
    {
      city: "New York",
      address: "456 Business Ave, Floor 15\nNew York, NY 10001",
      role: "East Coast Operations",
      timezone: "Eastern Time"
    },
    {
      city: "London",
      address: "789 Tech Square, Level 8\nLondon, EC2A 4NE, UK",
      role: "European Hub",
      timezone: "GMT"
    },
    {
      city: "Singapore",
      address: "321 Marina Bay, Tower 3\nSingapore 018987",
      role: "Asia-Pacific Center",
      timezone: "Singapore Time"
    }
  ];

  const inquiryTypes = [
    { value: "general", label: "General Information" },
    { value: "sales", label: "Sales & Pricing" },
    { value: "demo", label: "Schedule Demo" },
    { value: "partnership", label: "Partnership Opportunities" },
    { value: "support", label: "Technical Support" },
    { value: "enterprise", label: "Enterprise Solutions" },
    { value: "media", label: "Media & Press" },
    { value: "careers", label: "Careers & Jobs" }
  ];

  const faqs = [
    {
      question: "How quickly will I hear back from you?",
      answer: "We respond to all inquiries within 4 hours during business hours, and within 24 hours on weekends. Enterprise and implementation support requests are prioritized."
    },
    {
      question: "Can I see the A3cend LMS in action before purchasing?",
      answer: "Absolutely! We offer personalized 45-minute platform demonstrations where you can explore learning paths, assessments, coaching features, and analytics specific to your organization's needs."
    },
    {
      question: "Do you provide LMS implementation and migration support?",
      answer: "Yes, we provide comprehensive implementation support including data migration from existing LMS platforms, team training, custom configuration, and ongoing success management for all enterprise plans."
    },
    {
      question: "What's the best way to reach our learning solutions team?",
      answer: "For enterprise learning solutions, email enterprise@a3cend.com or select 'Enterprise Solutions' in the contact form for priority routing to our specialized learning implementation team."
    }
  ];

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log('Form submitted:', formData);
    // Here you would typically send the form data to your backend
    alert('Thank you for your message! We\'ll get back to you within 4 hours.');
  };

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
                  <Link to="/public/contact" className="text-[#04aac4] px-3 py-2 rounded-md text-sm font-medium">Contact</Link>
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
            We're Here to Help
          </Badge>
          <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 mb-6">
            Connect with the
            <span className="text-[#04aac4]"> A3cend Learning Team</span>
          </h1>
          <p className="text-xl text-gray-600 mb-8">
            Whether you're an organization seeking to transform workforce development, 
            a learning professional interested in AI-powered assessments, or a partner 
            exploring collaboration opportunities - we're here to support your learning 
            management journey. Let's start the conversation.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="#contact-form">
              <Button size="lg" className="bg-[#04aac4] hover:bg-[#036a79]">
                Send Message
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
            <Button variant="outline" size="lg" className="border-[#04aac4] text-[#04aac4] hover:bg-[#04aac4] hover:text-white">
              Schedule Demo Call
              <Calendar className="ml-2 h-5 w-5" />
            </Button>
          </div>
        </div>
      </section>

      {/* Contact Methods */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Multiple Ways to Connect
            </h2>
            <p className="text-lg text-gray-600">
              Choose the communication method that works best for you
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {contactMethods.map((method, index) => (
              <Card key={index} className="h-full hover:shadow-lg transition-shadow text-center">
                <CardHeader>
                  <div className="flex justify-center mb-4">
                    {method.icon}
                  </div>
                  <CardTitle className="text-lg">{method.title}</CardTitle>
                  <CardDescription>{method.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="font-semibold text-gray-900">{method.contact}</div>
                    <div className="text-sm text-gray-600">{method.availability}</div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Contact Form */}
      <section id="contact-form" className="py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Send Us a Message
            </h2>
            <p className="text-lg text-gray-600">
              Fill out the form below and we'll get back to you within 4 hours
            </p>
          </div>
          <Card className="max-w-2xl mx-auto">
            <CardContent className="p-8">
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <Label htmlFor="name">Full Name *</Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) => handleInputChange('name', e.target.value)}
                      placeholder="Your full name"
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="email">Email Address *</Label>
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => handleInputChange('email', e.target.value)}
                      placeholder="your.email@company.com"
                      required
                    />
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <Label htmlFor="company">Company/Organization</Label>
                    <Input
                      id="company"
                      value={formData.company}
                      onChange={(e) => handleInputChange('company', e.target.value)}
                      placeholder="Your company name"
                    />
                  </div>
                  <div>
                    <Label htmlFor="role">Your Role</Label>
                    <Input
                      id="role"
                      value={formData.role}
                      onChange={(e) => handleInputChange('role', e.target.value)}
                      placeholder="e.g., Executive Coach, HR Director"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="inquiry">Type of Inquiry *</Label>
                  <Select value={formData.inquiry} onValueChange={(value) => handleInputChange('inquiry', value)} required>
                    <SelectTrigger>
                      <SelectValue placeholder="Select inquiry type" />
                    </SelectTrigger>
                    <SelectContent>
                      {inquiryTypes.map((type) => (
                        <SelectItem key={type.value} value={type.value}>
                          {type.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="message">Message *</Label>
                  <Textarea
                    id="message"
                    value={formData.message}
                    onChange={(e) => handleInputChange('message', e.target.value)}
                    placeholder="Please describe how we can help you or what you'd like to learn more about..."
                    rows={6}
                    required
                  />
                </div>

                <Button type="submit" className="w-full bg-[#04aac4] hover:bg-[#036a79]">
                  Send Message
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Global Offices */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Our Global Presence
            </h2>
            <p className="text-lg text-gray-600">
              A3cend offices around the world, supporting coaches and organizations locally
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {offices.map((office, index) => (
              <Card key={index} className="h-full">
                <CardContent className="p-6">
                  <div className="flex items-center space-x-2 mb-3">
                    <MapPin className="h-5 w-5 text-[#04aac4]" />
                    <h3 className="font-semibold text-lg">{office.city}</h3>
                  </div>
                  <div className="space-y-2">
                    <div className="text-[#04aac4] font-medium text-sm">{office.role}</div>
                    <div className="text-sm text-gray-600 whitespace-pre-line">{office.address}</div>
                    <div className="flex items-center space-x-1 text-xs text-gray-500">
                      <Clock className="h-3 w-3" />
                      <span>{office.timezone}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Frequently Asked Questions
            </h2>
            <p className="text-lg text-gray-600">
              Quick answers to common questions about getting in touch
            </p>
          </div>
          <div className="space-y-6">
            {faqs.map((faq, index) => (
              <Card key={index}>
                <CardContent className="p-6">
                  <h3 className="font-semibold text-lg mb-3 text-gray-900">{faq.question}</h3>
                  <p className="text-gray-600 leading-relaxed">{faq.answer}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Enterprise CTA */}
      <section className="py-20 bg-gradient-to-r from-[#04aac4] to-[#036a79]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-3xl font-bold text-white mb-4">
                Enterprise Learning Solutions
              </h2>
              <p className="text-xl text-blue-100 mb-6">
                Ready to transform your organization's workforce development with AI-powered 
                learning management? Our enterprise team specializes in comprehensive 
                implementation and integration solutions.
              </p>
              <ul className="space-y-3 text-blue-100">
                <li className="flex items-center space-x-3">
                  <CheckCircle className="h-5 w-5 text-green-300" />
                  <span>Custom LMS implementation & data migration</span>
                </li>
                <li className="flex items-center space-x-3">
                  <CheckCircle className="h-5 w-5 text-green-300" />
                  <span>Dedicated learning success manager & training</span>
                </li>
                <li className="flex items-center space-x-3">
                  <CheckCircle className="h-5 w-5 text-green-300" />
                  <span>Enterprise pricing & volume licensing</span>
                </li>
                <li className="flex items-center space-x-3">
                  <CheckCircle className="h-5 w-5 text-green-300" />
                  <span>Integration with HRMS & existing learning systems</span>
                </li>
              </ul>
            </div>
            <div className="bg-white/10 rounded-xl p-8">
              <h3 className="text-xl font-semibold text-white mb-4">
                Ready to Get Started?
              </h3>
              <div className="space-y-4">
                <div>
                  <Label className="text-blue-100">Direct Enterprise Email</Label>
                  <div className="flex items-center space-x-2 mt-1">
                    <Mail className="h-4 w-4 text-blue-100" />
                    <span className="text-white font-medium">enterprise@a3cend.com</span>
                  </div>
                </div>
                <div>
                  <Label className="text-blue-100">Enterprise Sales Phone</Label>
                  <div className="flex items-center space-x-2 mt-1">
                    <Phone className="h-4 w-4 text-blue-100" />
                    <span className="text-white font-medium">+1 (555) 123-4500</span>
                  </div>
                </div>
                <Button variant="secondary" className="w-full bg-white text-[#04aac4] hover:bg-gray-100 mt-6">
                  Schedule Enterprise Demo
                  <Calendar className="ml-2 h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <h3 className="text-lg font-semibold mb-4">A3cend</h3>
              <p className="text-gray-400 mb-4">
                Transforming coaching through intelligent technology and human expertise.
              </p>
              <div className="flex items-center space-x-2">
                <Globe className="h-4 w-4 text-gray-400" />
                <span className="text-gray-400 text-sm">Available worldwide</span>
              </div>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Product</h4>
              <ul className="space-y-2 text-gray-400">
                <li><Link to="/public/features" className="hover:text-white">Features</Link></li>
                <li><Link to="/public/pricing" className="hover:text-white">Pricing</Link></li>
                <li><a href="#" className="hover:text-white">API Documentation</a></li>
                <li><a href="#" className="hover:text-white">Integrations</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Company</h4>
              <ul className="space-y-2 text-gray-400">
                <li><Link to="/public/about" className="hover:text-white">About Us</Link></li>
                <li><a href="#" className="hover:text-white">Careers</a></li>
                <li><a href="#" className="hover:text-white">Press & Media</a></li>
                <li><a href="#" className="hover:text-white">Partner Program</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Support</h4>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#" className="hover:text-white">Help Center</a></li>
                <li><Link to="/public/contact" className="hover:text-white">Contact Us</Link></li>
                <li><a href="#" className="hover:text-white">System Status</a></li>
                <li><a href="#" className="hover:text-white">Privacy Policy</a></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-800 mt-8 pt-8 text-center text-gray-400">
            <p>&copy; 2025 A3cend. All rights reserved. Empowering growth through intelligent coaching.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default ContactPage;