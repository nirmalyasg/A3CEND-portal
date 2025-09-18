import { useEffect, useState } from "react";
import { useNavigate, Link,useSearchParams,useLocation } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { insertUserSchema } from "@shared/schema";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useAuth } from "@/hooks/use-auth";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Loader2,
  ChevronRight,
  Users,
  LineChart,
  BrainCircuit,
  Sparkles,
  AlertCircle,
  Eye,
  EyeOff,
} from "lucide-react";

export default function AuthPage() {
  const location = useLocation();
const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTo = searchParams.get("redirect");
  const { user, loginMutation, registerMutation } = useAuth();
  const [loginError, setLoginError] = useState<string | null>(null);
  const [registerError, setRegisterError] = useState<string | null>(null);
  const [showLoginPassword, setShowLoginPassword] = useState<boolean>(false);
  const [showRegisterPassword, setShowRegisterPassword] =
    useState<boolean>(false);

  const loginForm = useForm({
    resolver: zodResolver(
      insertUserSchema.pick({ username: true, password: true }),
    ),
    defaultValues: { username: "", password: "" },
  });

  const registerForm = useForm({
    resolver: zodResolver(insertUserSchema),
    defaultValues: {
      username: "",
      password: "",
      displayName: "",
      email: "",
      userType: "learner" as "learner" | "coach" | "admin",
      passwordChangeRequired: true,
      company: "",
      department: "",
      jobTitle: "",
    },
  });

  useEffect(() => {
    // Check for login success
    if (user) {
      if(redirectTo && user.userType==='learner'){
        navigate(redirectTo);
        return
      }
      // Check if there's a redirect path stored from login
      const redirectPath = location?.state?.from?.pathname ||sessionStorage.getItem("loginRedirectPath");
      if (redirectPath) {
        // Clear the stored path
        sessionStorage.removeItem("loginRedirectPath");
        // Navigate to the stored path
        navigate(redirectPath);
      } else {
        // Redirect to appropriate dashboard based on user type
        switch (user.userType) {
          case 'learner':
            navigate("/dashboard");
            break;
          case 'coach':
            navigate("/coach-dashboard");
            break;
          case 'admin':
            navigate("/admin");
            break;
          case 'coaching_company':
            navigate("/coaching-company/dashboard");
            break;
          default:
            navigate("/dashboard");
        }
      }
    }

    // Check for logout success flag
    const logoutSuccess = sessionStorage.getItem("logoutSuccess");
    if (logoutSuccess === "true" && !user) {
      // Clear the flag
      sessionStorage.removeItem("logoutSuccess");
      sessionStorage.removeItem("logoutError");
    }
  }, [user, navigate]);

  const handleLogin = async (data: { username: string; password: string }) => {
    setLoginError(null); // Clear previous errors
    try {
      await loginMutation.mutateAsync(data);
    } catch (error) {
      console.log("Login failed:", error);
      console.log("Login failed error message:", error?.message);
      setLoginError(error?.message||"Invalid username or password. Please try again.");
    }
  };

  const handleRegister = async (data: {
    username: string;
    password: string;
    displayName: string;
    email: string;
    userType: "learner" | "coach" | "admin";
    passwordChangeRequired: boolean;
    company?: string;
    department?: string;
    jobTitle?: string;
  }) => {
    setRegisterError(null); // Clear previous errors
    try {
      await registerMutation.mutateAsync(data);
      
    } catch (error) {
      console.error("Registration failed:", error);
      setRegisterError(
        "Registration failed. This username or email may already be in use.",
      );
    }
  };

  if (user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-gradient-to-br from-[#04aac4]/5 to-white">
      {/* Left Section - Value Proposition */}
      <div className="md:w-1/2 p-10 flex flex-col justify-center bg-white">
        <div className="max-w-lg mx-auto">
          <div className="mb-10">
            <div className="flex items-center gap-4 mb-6">
              <img
                src="https://lh3.googleusercontent.com/pw/AP1GczPiVp-V_m4N8vViS6JQcVgjjaupX3HT3t9CMSHknMZxarntvAg_lwXxs5DpIDAArJ9713M60mBLXfj0_dTJN_nFvxoY5L70eiCoonNyCxvcewUyX2aq=w2400"
                alt="A3CEND"
                className="h-20"
              />
              <h1 className="text-5xl font-bold text-[#028096] leading-tight">
                LEAP
              </h1>
            </div>
            <p className="text-xl text-gray-600 my-6">
              Transform your workforce with AI-powered skill assessment and
              personalized learning experiences.
            </p>
          </div>

          <div className="space-y-6">
            <div className="flex items-start gap-4">
              <div className="bg-[#04aac4]/10 p-3 rounded-xl">
                <Users className="h-6 w-6 text-[#04aac4]" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-[#028096]">
                  Collaborative Learning
                </h3>
                <p className="text-gray-600 mt-1">
                  Create a culture of continuous improvement through team
                  collaboration.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="bg-[#fa6793]/10 p-3 rounded-xl">
                <LineChart className="h-6 w-6 text-[#fa6793]" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-[#028096]">
                  Skill Assessment
                </h3>
                <p className="text-gray-600 mt-1">
                  Identify gaps and opportunities for targeted professional
                  development.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="bg-[#04aac4]/10 p-3 rounded-xl">
                <BrainCircuit className="h-6 w-6 text-[#04aac4]" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-[#028096]">
                  AI-Powered Insights
                </h3>
                <p className="text-gray-600 mt-1">
                  Advanced analytics and personalized recommendations for
                  optimal growth.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="bg-[#fa6793]/10 p-3 rounded-xl">
                <Sparkles className="h-6 w-6 text-[#fa6793]" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-[#028096]">
                  Personalized Learning
                </h3>
                <p className="text-gray-600 mt-1">
                  Customized learning paths tailored to individual needs and
                  goals.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Section - Authentication */}
      <div className="md:w-1/2 p-10 flex items-center justify-center relative overflow-hidden">
        {/* Background Image with Blue Overlay - positioned more to the left */}
        <div
          className="absolute inset-0 bg-cover"
          style={{
            backgroundImage:
              "url('https://lh3.googleusercontent.com/pw/AP1GczProK9DOoqb6q4G_xDL8DkCoLrVrpUD6PFoszWl29xYDVJE_bXtryD2OjjLaA3HiorrBElxpbI_EWt0Yc71anHVkxFoSs3Pt4JU_VvA5i42gHoHvQ11=w2400')",
            backgroundPosition: "left center",
          }}
        ></div>
        <div className="absolute inset-0 bg-[#04aac4]/80"></div>

        {/* Abstract background pattern overlay for additional visual interest */}
        <div className="absolute inset-0 opacity-20">
          <div className="absolute top-10 right-10 w-40 h-40 rounded-full bg-[#fa6793]/30"></div>
          <div className="absolute bottom-20 left-20 w-60 h-60 rounded-full bg-[#fa6793]/20"></div>
          <div className="absolute top-1/2 left-1/4 w-20 h-20 rounded-full bg-[#fa6793]/30"></div>
        </div>

        <div className="relative z-10 w-full max-w-md">
          <div className="text-white mb-8 text-center">
            <h2 className="text-3xl font-bold">Welcome</h2>
            <p className="mt-2 text-white/80">
              Sign in to access your personalized learning experience
            </p>
          </div>

          <Card className="border-0 shadow-xl bg-white/10 backdrop-blur-md">
            <CardContent className="pt-6">
              <Tabs defaultValue="login">
                <TabsList className="grid w-full grid-cols-2 mb-6 bg-white/20">
                  <TabsTrigger
                    value="login"
                    className="data-[state=active]:bg-white data-[state=active]:text-[#fa6793] data-[state=inactive]:text-white/90 data-[state=active]:shadow-none py-3"
                  >
                    Login
                  </TabsTrigger>
                  <TabsTrigger
                    value="register"
                    className="data-[state=active]:bg-white data-[state=active]:text-[#fa6793] data-[state=inactive]:text-white/90 data-[state=active]:shadow-none rounded-md transition-all py-3"
                  >
                    Register
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="login">
                  <Form {...loginForm}>
                    <form
                      onSubmit={loginForm.handleSubmit(handleLogin)}
                      className="space-y-5"
                    >
                      <FormField
                        control={loginForm.control}
                        name="username"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-white font-medium">
                              Username or Email
                            </FormLabel>
                            <FormControl>
                              <Input
                                {...field}
                                autoComplete="username"
                                className="h-11 bg-white/20 border-0 text-white placeholder:text-white/60 focus-visible:ring-white/30"
                                placeholder="Enter your username or email"
                              />
                            </FormControl>
                            <FormMessage className="text-red-200" />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={loginForm.control}
                        name="password"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-white font-medium">
                              Password
                            </FormLabel>
                            <FormControl>
                              <div className="relative">
                                <Input
                                  type={showLoginPassword ? "text" : "password"}
                                  {...field}
                                  autoComplete="current-password"
                                  className="h-11 bg-white/20 border-0 text-white placeholder:text-white/60 focus-visible:ring-white/30 pr-10"
                                  placeholder="Enter your password"
                                />
                                <button
                                  type="button"
                                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-white/70 hover:text-white transition-colors focus:outline-none"
                                  onClick={() =>
                                    setShowLoginPassword(!showLoginPassword)
                                  }
                                  tabIndex={-1}
                                  aria-label={
                                    showLoginPassword
                                      ? "Hide password"
                                      : "Show password"
                                  }
                                >
                                  {showLoginPassword ? (
                                    <EyeOff className="h-5 w-5" />
                                  ) : (
                                    <Eye className="h-5 w-5" />
                                  )}
                                </button>
                              </div>
                            </FormControl>
                            <FormMessage className="text-red-200" />
                          </FormItem>
                        )}
                      />
                      {loginError && (
                        <Alert className="bg-red-500/20 border-red-500/50 text-white mb-2">
                          <AlertCircle className="h-4 w-4 text-white" />
                          <AlertDescription className="text-sm">
                            {loginError}
                          </AlertDescription>
                        </Alert>
                      )}
                      <Button
                        type="submit"
                        className="w-full h-11 font-medium text-base bg-[#fa6793] text-white hover:bg-[#fa6793]/90 shadow-md group"
                        disabled={loginMutation.isPending}
                      >
                        {loginMutation.isPending ? (
                          <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                        ) : null}
                        Sign In
                        <ChevronRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
                      </Button>
                      <div className="mt-4 text-center">
                        <Link
                          to="/forgot-password"
                          className="text-white/90 hover:text-white text-sm hover:underline transition-colors"
                        >
                          Forgot your password?
                        </Link>
                      </div>
                    </form>
                  </Form>
                </TabsContent>

                <TabsContent value="register">
                  <Form {...registerForm}>
                    <form
                      onSubmit={registerForm.handleSubmit((data) => {
                        const formattedData = {
                          ...data,
                          userType: data.userType as
                            | "learner"
                            | "coach"
                            | "admin",
                        };
                        handleRegister(formattedData);
                      })}
                      className="space-y-4"
                    >
                      {/* Account Type Selection - Moved to the top */}
                      {/* <FormField
                        control={registerForm.control}
                        name="userType"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-white font-medium">
                              Account Type
                            </FormLabel>
                            <div className="flex gap-4 mt-2">
                              <div
                                className={`border rounded-lg p-3 flex-1 text-center cursor-pointer transition-all ${
                                  field.value === "learner"
                                    ? "border-white bg-white/30 text-white"
                                    : "border-white/30 text-white/80 hover:bg-white/10"
                                }`}
                                onClick={() => field.onChange("learner")}
                              >
                                <div className="font-medium">Learner</div>
                                <div className="text-xs text-white/80 mt-1">
                                  Take courses & assessments
                                </div>
                              </div>
                              <div
                                className={`border rounded-lg p-3 flex-1 text-center cursor-pointer transition-all ${
                                  field.value === "coach"
                                    ? "border-white bg-white/30 text-white"
                                    : "border-white/30 text-white/80 hover:bg-white/10"
                                }`}
                                onClick={() => field.onChange("coach")}
                              >
                                <div className="font-medium">Coach</div>
                                <div className="text-xs text-white/80 mt-1">
                                  Mentor & guide learners
                                </div>
                              </div>
                            </div>
                            <FormMessage className="text-red-200" />
                          </FormItem>
                        )}
                      /> */}

                      {/* Common fields for all account types */}
                      <FormField
                        control={registerForm.control}
                        name="displayName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-white font-medium">
                              Full Name
                            </FormLabel>
                            <FormControl>
                              <Input
                                {...field}
                                className="h-11 bg-white/20 border-0 text-white placeholder:text-white/60 focus-visible:ring-white/30"
                                placeholder="Enter your full name"
                              />
                            </FormControl>
                            <FormMessage className="text-red-200" />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={registerForm.control}
                        name="email"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-white font-medium">
                              Email
                            </FormLabel>
                            <FormControl>
                              <Input
                                {...field}
                                type="email"
                                autoComplete="email"
                                className="h-11 bg-white/20 border-0 text-white placeholder:text-white/60 focus-visible:ring-white/30"
                                placeholder="Enter your email address"
                              />
                            </FormControl>
                            <FormMessage className="text-red-200" />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={registerForm.control}
                        name="username"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-white font-medium">
                              Username
                            </FormLabel>
                            <FormControl>
                              <Input
                                {...field}
                                autoComplete="username"
                                className="h-11 bg-white/20 border-0 text-white placeholder:text-white/60 focus-visible:ring-white/30"
                                placeholder="Choose a username"
                              />
                            </FormControl>
                            <FormMessage className="text-red-200" />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={registerForm.control}
                        name="password"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-white font-medium">
                              Password
                            </FormLabel>
                            <FormControl>
                              <div className="relative">
                                <Input
                                  type={
                                    showRegisterPassword ? "text" : "password"
                                  }
                                  {...field}
                                  autoComplete="new-password"
                                  className="h-11 bg-white/20 border-0 text-white placeholder:text-white/60 focus-visible:ring-white/30 pr-10"
                                  placeholder="Create a password"
                                />
                                <button
                                  type="button"
                                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-white/70 hover:text-white transition-colors focus:outline-none"
                                  onClick={() =>
                                    setShowRegisterPassword(
                                      !showRegisterPassword,
                                    )
                                  }
                                  tabIndex={-1}
                                  aria-label={
                                    showRegisterPassword
                                      ? "Hide password"
                                      : "Show password"
                                  }
                                >
                                  {showRegisterPassword ? (
                                    <EyeOff className="h-5 w-5" />
                                  ) : (
                                    <Eye className="h-5 w-5" />
                                  )}
                                </button>
                              </div>
                            </FormControl>
                            <FormMessage className="text-red-200" />
                          </FormItem>
                        )}
                      />

                      {/* Additional fields for learner registration */}
                      {registerForm.watch("userType") === "learner" && (
                        <>
                          <FormField
                            control={registerForm.control}
                            name="company"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-white font-medium">
                                  Company
                                </FormLabel>
                                <FormControl>
                                  <Input
                                    {...field}
                                    className="h-11 bg-white/20 border-0 text-white placeholder:text-white/60 focus-visible:ring-white/30"
                                    placeholder="Enter your company name"
                                  />
                                </FormControl>
                                <FormMessage className="text-red-200" />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={registerForm.control}
                            name="department"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-white font-medium">
                                  Department
                                </FormLabel>
                                <FormControl>
                                  <Input
                                    {...field}
                                    className="h-11 bg-white/20 border-0 text-white placeholder:text-white/60 focus-visible:ring-white/30"
                                    placeholder="Enter your department"
                                  />
                                </FormControl>
                                <FormMessage className="text-red-200" />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={registerForm.control}
                            name="jobTitle"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-white font-medium">
                                  Job Title
                                </FormLabel>
                                <FormControl>
                                  <Input
                                    {...field}
                                    className="h-11 bg-white/20 border-0 text-white placeholder:text-white/60 focus-visible:ring-white/30"
                                    placeholder="Enter your job title"
                                  />
                                </FormControl>
                                <FormMessage className="text-red-200" />
                              </FormItem>
                            )}
                          />
                        </>
                      )}
                      {registerError && (
                        <Alert className="bg-red-500/20 border-red-500/50 text-white mb-2">
                          <AlertCircle className="h-4 w-4 text-white" />
                          <AlertDescription className="text-sm">
                            {registerError}
                          </AlertDescription>
                        </Alert>
                      )}
                      <Button
                        type="submit"
                        className="w-full h-11 mt-6 font-medium text-base bg-[#fa6793] text-white hover:bg-[#fa6793]/90 shadow-md group"
                        disabled={registerMutation.isPending}
                      >
                        {registerMutation.isPending ? (
                          <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                        ) : null}
                        Create Account
                        <ChevronRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
                      </Button>
                    </form>
                  </Form>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
          
          {/* Coaching Company Registration Link */}
          <div className="mt-6 text-center">
            <p className="text-white/80 text-sm">
              Are you a coaching company?{" "}
              <Link 
                to="/coaching-company/register" 
                className="text-[#fa6793] hover:text-[#fa6793]/80 font-medium underline"
              >
                Register your company here
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
