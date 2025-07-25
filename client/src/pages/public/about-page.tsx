import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Target, Users, Lightbulb, Award, Heart, Zap, 
  ArrowRight, TrendingUp, Shield, Globe
} from "lucide-react";
import { Link } from "react-router-dom";

const AboutPage = () => {
  const values = [
    {
      icon: <Target className="h-6 w-6 text-blue-600" />,
      title: "Results-Driven",
      description: "We believe coaching should deliver measurable outcomes. Every feature is designed to help coaches demonstrate their impact."
    },
    {
      icon: <Users className="h-6 w-6 text-green-600" />,
      title: "Coach-Centric",
      description: "Built by coaches, for coaches. We understand the unique challenges and opportunities in the coaching profession."
    },
    {
      icon: <Lightbulb className="h-6 w-6 text-purple-600" />,
      title: "Innovation",
      description: "We leverage cutting-edge technology like AI and machine learning to enhance the coaching experience."
    },
    {
      icon: <Shield className="h-6 w-6 text-red-600" />,
      title: "Trust & Security",
      description: "Your client relationships are sacred. We ensure the highest levels of security and privacy protection."
    }
  ];

  const team = [
    {
      name: "Alex Chen",
      role: "CEO & Co-founder",
      bio: "Former executive coach with 15+ years helping Fortune 500 leaders. Stanford MBA.",
      expertise: "Leadership Development, Executive Coaching"
    },
    {
      name: "Sarah Rodriguez",
      role: "CTO & Co-founder", 
      bio: "Former tech lead at coaching platforms. MIT Computer Science, passionate about AI applications.",
      expertise: "AI/ML, Platform Architecture"
    },
    {
      name: "Michael Johnson",
      role: "Head of Product",
      bio: "Product management veteran from learning platforms. Deep expertise in user experience design.",
      expertise: "Product Strategy, UX Design"
    },
    {
      name: "Dr. Lisa Park",
      role: "Chief Learning Officer",
      bio: "PhD in Organizational Psychology. Former head of talent development at major consulting firm.",
      expertise: "Assessment Design, Learning Science"
    }
  ];

  const milestones = [
    {
      year: "2022",
      title: "Company Founded",
      description: "A3cend was founded by executive coaches who experienced firsthand the need for better coaching technology."
    },
    {
      year: "2023",
      title: "Beta Launch",
      description: "Launched beta with 50 coaches, focusing on core session management and client tracking features."
    },
    {
      year: "2024",
      title: "AI Integration",
      description: "Introduced AI-powered insights and assessment analysis, revolutionizing coaching effectiveness measurement."
    },
    {
      year: "2025",
      title: "Enterprise Growth",
      description: "Expanded to serve major corporations and coaching companies with advanced team management features."
    }
  ];

  const stats = [
    { number: "500+", label: "Active Coaches" },
    { number: "5,000+", label: "Coaching Sessions" },
    { number: "50+", label: "Enterprise Clients" },
    { number: "98%", label: "Customer Satisfaction" }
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
                  <Link to="/public/about" className="text-blue-600 px-3 py-2 rounded-md text-sm font-medium">About</Link>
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
            Our Story
          </Badge>
          <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 mb-6">
            Empowering Coaches to
            <span className="text-blue-600"> Change the World</span>
          </h1>
          <p className="text-xl text-gray-600 mb-8">
            A3cend was born from a simple belief: great coaches deserve great tools. 
            We're on a mission to help professional coaches deliver exceptional results 
            and scale their impact through intelligent technology.
          </p>
        </div>
      </section>

      {/* Mission & Vision */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            <div>
              <div className="flex items-center space-x-2 mb-4">
                <Target className="h-6 w-6 text-blue-600" />
                <h2 className="text-2xl font-bold text-gray-900">Our Mission</h2>
              </div>
              <p className="text-lg text-gray-600 mb-6">
                To democratize access to world-class coaching by providing professional coaches 
                with the technology they need to deliver measurable results and scale their impact.
              </p>
              <p className="text-gray-600">
                We believe that coaching has the power to transform individuals, teams, and organizations. 
                Our platform amplifies that power by giving coaches the tools to track progress, 
                demonstrate value, and reach more people than ever before.
              </p>
            </div>
            <div>
              <div className="flex items-center space-x-2 mb-4">
                <Lightbulb className="h-6 w-6 text-purple-600" />
                <h2 className="text-2xl font-bold text-gray-900">Our Vision</h2>
              </div>
              <p className="text-lg text-gray-600 mb-6">
                A world where every professional has access to personalized coaching that 
                helps them reach their full potential, supported by intelligent technology 
                that makes coaching more effective and accessible.
              </p>
              <p className="text-gray-600">
                We envision a future where coaching is data-driven, outcomes are measurable, 
                and the impact of great coaches can be felt at scale across organizations and communities.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">Our Values</h2>
            <p className="text-lg text-gray-600">
              The principles that guide everything we do
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {values.map((value, index) => (
              <Card key={index} className="h-full text-center hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="flex justify-center mb-4">
                    {value.icon}
                  </div>
                  <CardTitle className="text-lg">{value.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-gray-600">
                    {value.description}
                  </CardDescription>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="py-20 bg-blue-600">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-white mb-4">Our Impact</h2>
            <p className="text-xl text-blue-100">
              Numbers that show the difference we're making
            </p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat, index) => (
              <div key={index} className="text-center">
                <div className="text-4xl font-bold text-white mb-2">{stat.number}</div>
                <div className="text-blue-100">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Timeline */}
      <section className="py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">Our Journey</h2>
            <p className="text-lg text-gray-600">
              Key milestones in our mission to transform coaching
            </p>
          </div>
          <div className="space-y-8">
            {milestones.map((milestone, index) => (
              <div key={index} className="flex items-start space-x-6">
                <div className="flex-shrink-0">
                  <div className="flex items-center justify-center w-12 h-12 bg-blue-600 text-white rounded-full font-bold">
                    {milestone.year}
                  </div>
                </div>
                <div className="flex-1">
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">{milestone.title}</h3>
                  <p className="text-gray-600">{milestone.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Team */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">Meet Our Team</h2>
            <p className="text-lg text-gray-600">
              The passionate experts behind A3cend
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {team.map((member, index) => (
              <Card key={index} className="h-full text-center">
                <CardHeader>
                  <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full mx-auto mb-4 flex items-center justify-center text-white text-2xl font-bold">
                    {member.name.charAt(0)}
                  </div>
                  <CardTitle className="text-lg">{member.name}</CardTitle>
                  <CardDescription className="text-blue-600 font-medium">
                    {member.role}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-600 text-sm mb-3">{member.bio}</p>
                  <Badge variant="outline" className="text-xs">{member.expertise}</Badge>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Company Culture */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-3xl font-bold text-gray-900 mb-6">
                Why Work With Us?
              </h2>
              <div className="space-y-4">
                <div className="flex items-start space-x-3">
                  <Heart className="h-6 w-6 text-red-500 mt-0.5" />
                  <div>
                    <h3 className="font-semibold text-gray-900">Purpose-Driven</h3>
                    <p className="text-gray-600">We're passionate about empowering coaches to change lives.</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <TrendingUp className="h-6 w-6 text-green-500 mt-0.5" />
                  <div>
                    <h3 className="font-semibold text-gray-900">Growth-Oriented</h3>
                    <p className="text-gray-600">We invest in our team's professional development and career growth.</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <Globe className="h-6 w-6 text-blue-500 mt-0.5" />
                  <div>
                    <h3 className="font-semibold text-gray-900">Remote-First</h3>
                    <p className="text-gray-600">Work from anywhere while being part of a collaborative global team.</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <Award className="h-6 w-6 text-purple-500 mt-0.5" />
                  <div>
                    <h3 className="font-semibold text-gray-900">Excellence-Focused</h3>
                    <p className="text-gray-600">We strive for excellence in everything we build and deliver.</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg p-8 text-white">
              <h3 className="text-2xl font-bold mb-4">Join Our Mission</h3>
              <p className="mb-6">
                Ready to help us transform the coaching industry? We're always looking for 
                talented individuals who share our passion for empowering coaches.
              </p>
              <ul className="space-y-2 mb-6">
                <li className="flex items-center space-x-2">
                  <Zap className="h-5 w-5" />
                  <span>Competitive compensation</span>
                </li>
                <li className="flex items-center space-x-2">
                  <Zap className="h-5 w-5" />
                  <span>Equity participation</span>
                </li>
                <li className="flex items-center space-x-2">
                  <Zap className="h-5 w-5" />
                  <span>Flexible work arrangements</span>
                </li>
                <li className="flex items-center space-x-2">
                  <Zap className="h-5 w-5" />
                  <span>Learning & development budget</span>
                </li>
              </ul>
              <Button variant="secondary" size="lg" className="w-full">
                View Open Positions
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-blue-600">
        <div className="max-w-4xl mx-auto text-center px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-white mb-4">
            Ready to Transform Your Coaching Practice?
          </h2>
          <p className="text-xl text-blue-100 mb-8">
            Join the coaches who are already using A3cend to deliver exceptional results.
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
                Contact Us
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

export default AboutPage;