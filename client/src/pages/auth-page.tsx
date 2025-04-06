import { useEffect } from "react";
import { useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { insertUserSchema } from "@shared/schema";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useAuth } from "@/hooks/use-auth";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function AuthPage() {
  const [location, navigate] = useLocation();
  const { user, loginMutation, registerMutation } = useAuth();

  const loginForm = useForm({
    resolver: zodResolver(insertUserSchema.pick({ username: true, password: true })),
    defaultValues: { username: "", password: "" },
  });

  const registerForm = useForm({
    resolver: zodResolver(insertUserSchema),
    defaultValues: { 
      username: "", 
      password: "", 
      displayName: "", 
      email: "", 
      userType: "learner" as 'learner' | 'coach' | 'admin',
      passwordChangeRequired: true
    },
  });

  useEffect(() => {
    // If user is already logged in, redirect to home page
    if (user) {
      navigate("/");
    }
  }, [user, navigate]);

  const handleLogin = async (data: { username: string; password: string }) => {
    try {
      await loginMutation.mutateAsync(data);
      // The useEffect above will handle navigation once the user state is updated
    } catch (error) {
      console.error('Login failed:', error);
    }
  };

  const handleRegister = async (data: { 
    username: string; 
    password: string; 
    displayName: string;
    email: string;
    userType: 'learner' | 'coach' | 'admin';
    passwordChangeRequired: boolean;
  }) => {
    try {
      await registerMutation.mutateAsync(data);
      // The useEffect above will handle navigation once the user state is updated
    } catch (error) {
      console.error('Registration failed:', error);
    }
  };

  // If we're already logged in and waiting for navigation, show loading state
  if (user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      {/* Left Section - Login/Register Form */}
      <div className="flex-1 flex items-center justify-center p-8 bg-gradient-to-b from-white to-primary/5">
        <div className="w-full max-w-md">
          <div className="mb-8 text-center">
            <img 
              src="https://a3cendkb.s3.eu-north-1.amazonaws.com/branding/a3cend-logo-horizontal.png" 
              alt="A3CEND Learning" 
              className="h-12 mx-auto mb-6"
            />
            <h1 className="text-3xl font-bold gradient-text mb-2">Welcome to A3CEND</h1>
            <p className="text-gray-600">Sign in or create an account to access your personalized learning experience</p>
          </div>
          
          <Card className="border-0 shadow-lg">
            <CardContent className="pt-6">
              <Tabs defaultValue="login">
                <TabsList className="grid w-full grid-cols-2 mb-6 bg-gray-100">
                  <TabsTrigger value="login" className="data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-none rounded-md transition-all py-3">Login</TabsTrigger>
                  <TabsTrigger value="register" className="data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-none rounded-md transition-all py-3">Register</TabsTrigger>
                </TabsList>

                <TabsContent value="login">
                  <Form {...loginForm}>
                    <form onSubmit={loginForm.handleSubmit(handleLogin)} className="space-y-5">
                      <FormField
                        control={loginForm.control}
                        name="username"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-gray-700">Username</FormLabel>
                            <FormControl>
                              <Input 
                                {...field} 
                                autoComplete="username" 
                                className="h-11 border-gray-200 focus-visible:ring-primary/30"
                                placeholder="Enter your username" 
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={loginForm.control}
                        name="password"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-gray-700">Password</FormLabel>
                            <FormControl>
                              <Input 
                                type="password" 
                                {...field} 
                                autoComplete="current-password" 
                                className="h-11 border-gray-200 focus-visible:ring-primary/30"
                                placeholder="Enter your password"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <Button 
                        type="submit" 
                        className="w-full h-11 mt-6 font-medium text-base shadow-md hover:opacity-90"
                        disabled={loginMutation.isPending}
                      >
                        {loginMutation.isPending ? (
                          <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                        ) : null}
                        Sign In
                      </Button>
                    </form>
                  </Form>
                </TabsContent>

                <TabsContent value="register">
                  <Form {...registerForm}>
                    <form onSubmit={registerForm.handleSubmit((data) => {
                        // Cast the userType to the expected literal type
                        const formattedData = {
                          ...data,
                          userType: data.userType as 'learner' | 'coach' | 'admin'
                        };
                        handleRegister(formattedData);
                      })} className="space-y-5">
                      <FormField
                        control={registerForm.control}
                        name="displayName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-gray-700">Full Name</FormLabel>
                            <FormControl>
                              <Input 
                                {...field} 
                                className="h-11 border-gray-200 focus-visible:ring-primary/30"
                                placeholder="Enter your full name"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={registerForm.control}
                        name="email"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-gray-700">Email</FormLabel>
                            <FormControl>
                              <Input 
                                {...field} 
                                type="email"
                                autoComplete="email" 
                                className="h-11 border-gray-200 focus-visible:ring-primary/30" 
                                placeholder="Enter your email address"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={registerForm.control}
                        name="username"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-gray-700">Username</FormLabel>
                            <FormControl>
                              <Input 
                                {...field} 
                                autoComplete="username" 
                                className="h-11 border-gray-200 focus-visible:ring-primary/30" 
                                placeholder="Choose a username"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={registerForm.control}
                        name="password"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-gray-700">Password</FormLabel>
                            <FormControl>
                              <Input 
                                type="password" 
                                {...field} 
                                autoComplete="new-password" 
                                className="h-11 border-gray-200 focus-visible:ring-primary/30"
                                placeholder="Create a password"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={registerForm.control}
                        name="userType"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-gray-700">Account Type</FormLabel>
                            <div className="flex gap-4 mt-2">
                              <div
                                className={`border rounded-lg p-3 flex-1 text-center cursor-pointer transition-all ${
                                  field.value === 'learner'
                                    ? 'border-primary bg-primary/5'
                                    : 'border-gray-200 hover:border-gray-300'
                                }`}
                                onClick={() => field.onChange('learner')}
                              >
                                <div className="font-medium">Learner</div>
                                <div className="text-xs text-gray-500 mt-1">Take courses & assessments</div>
                              </div>
                              <div
                                className={`border rounded-lg p-3 flex-1 text-center cursor-pointer transition-all ${
                                  field.value === 'coach'
                                    ? 'border-primary bg-primary/5'
                                    : 'border-gray-200 hover:border-gray-300'
                                }`}
                                onClick={() => field.onChange('coach')}
                              >
                                <div className="font-medium">Coach</div>
                                <div className="text-xs text-gray-500 mt-1">Mentor & guide learners</div>
                              </div>
                            </div>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <Button 
                        type="submit" 
                        className="w-full h-11 mt-6 font-medium text-base shadow-md hover:opacity-90"
                        disabled={registerMutation.isPending}
                      >
                        {registerMutation.isPending ? (
                          <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                        ) : null}
                        Create Account
                      </Button>
                    </form>
                  </Form>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Right Section - Interactive Features Showcase */}
      <div className="hidden md:flex flex-1 flex-col bg-gradient-to-br from-primary to-secondary overflow-hidden">
        <div className="flex-1 p-12 flex flex-col">
          <div className="mt-8 mb-12">
            <h1 className="text-4xl font-bold text-white leading-tight">
              Transform Your Workforce With Smart Learning
            </h1>
            <p className="text-white/90 text-lg mt-4">
              A3CEND Learning Management System delivers AI-powered skill assessment and personalized learning experiences.
            </p>
          </div>
          
          {/* Features with Images */}
          <div className="grid gap-8 mt-auto">
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 shadow-lg">
              <div className="flex flex-col md:flex-row gap-6 items-center">
                <div className="w-full md:w-1/2 rounded-lg overflow-hidden">
                  <img src="/attached_assets/4.png" alt="Collaborative Learning" className="w-full h-auto object-cover rounded-lg shadow-md" />
                </div>
                <div className="w-full md:w-1/2 text-white">
                  <h3 className="text-xl font-semibold mb-2">Collaborative Learning</h3>
                  <p className="text-white/80">Teams collaborate on learning paths and skill development, creating a culture of continuous improvement.</p>
                  <div className="flex gap-2 mt-4">
                    <Badge className="bg-white/20 hover:bg-white/30 text-white">Teams</Badge>
                    <Badge className="bg-white/20 hover:bg-white/30 text-white">Collaboration</Badge>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 shadow-lg">
              <div className="flex flex-col md:flex-row gap-6 items-center">
                <div className="w-full md:w-1/2 text-white order-2 md:order-1">
                  <h3 className="text-xl font-semibold mb-2">Skill Assessment</h3>
                  <p className="text-white/80">Intelligent skill evaluations identify gaps and opportunities for targeted professional development.</p>
                  <div className="flex gap-2 mt-4">
                    <Badge className="bg-white/20 hover:bg-white/30 text-white">AI Analysis</Badge>
                    <Badge className="bg-white/20 hover:bg-white/30 text-white">Skills</Badge>
                  </div>
                </div>
                <div className="w-full md:w-1/2 rounded-lg overflow-hidden order-1 md:order-2">
                  <img src="/attached_assets/7.png" alt="Skill Assessment" className="w-full h-auto object-cover rounded-lg shadow-md" />
                </div>
              </div>
            </div>
          </div>
          
          {/* Bottom Features Icons */}
          <div className="grid grid-cols-2 gap-6 mt-8 text-white">
            <div className="flex items-start gap-3">
              <div className="rounded-full bg-white/20 p-2 mt-1">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
              </div>
              <div>
                <h3 className="font-semibold">Personalized Learning</h3>
                <p className="text-sm text-white/80">Tailored to individual needs</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="rounded-full bg-white/20 p-2 mt-1">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2v4m0 12v4M4.93 4.93l2.83 2.83m8.48 8.48 2.83 2.83M2 12h4m12 0h4M4.93 19.07l2.83-2.83m8.48-8.48 2.83-2.83"></path></svg>
              </div>
              <div>
                <h3 className="font-semibold">AI-Powered Insights</h3>
                <p className="text-sm text-white/80">Advanced analytics and recommendations</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}