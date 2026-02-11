// import { useState } from "react";
// import { Link, useLocation } from "wouter";
// import { useForm } from "react-hook-form";
// import { zodResolver } from "@hookform/resolvers/zod";
// import { z } from "zod";
// import { Button } from "@/components/ui/button";
// import { Input } from "@/components/ui/input";
// import { Textarea } from "@/components/ui/textarea";
// import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
// import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
// import { useToast } from "@/hooks/use-toast";
// import { apiRequest } from "@/lib/queryClient";
// import { insertCoachingCompanySchema } from "@shared/schema";
// import { Building, Users, Mail, Phone, MapPin } from "lucide-react";

// const registerSchema = z.object({
//   companyName: z.string().min(1, "Company name is required"),
//   email: z.string().email("Valid email is required"),
//   phoneNumber: z.string().optional(),
//   address: z.string().optional(),
//   description: z.string().optional(),
//   website: z.string().url("Must be a valid URL").optional().or(z.literal("")),
//   password: z.string().min(8, "Password must be at least 8 characters"),
//   confirmPassword: z.string(),
// }).refine((data) => data.password === data.confirmPassword, {
//   message: "Passwords don't match",
//   path: ["confirmPassword"],
// });

// type RegisterFormData = z.infer<typeof registerSchema>;

// export default function CoachingCompanyRegister() {
//   const [, setLocation] = useLocation();
//   const [isSubmitting, setIsSubmitting] = useState(false);
//   const { toast } = useToast();

//   const form = useForm<RegisterFormData>({
//     resolver: zodResolver(registerSchema),
//     defaultValues: {
//       companyName: "",
//       email: "",
//       phoneNumber: "",
//       address: "",
//       description: "",
//       website: "",
//       password: "",
//       confirmPassword: "",
//     },
//   });

//   const onSubmit = async (data: RegisterFormData) => {
//     setIsSubmitting(true);
//     try {
//       // First create the user account
//       // Generate username from company name
//       const username = data.companyName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 20) + Date.now().toString().slice(-4);

//       const userResponse = await apiRequest("/api/register", {
//         method: "POST",
//         body: {
//           username: username,
//           email: data.email,
//           password: data.password,
//           displayName: data.companyName,
//           userType: "coaching_company",
//         },
//       });

//       if (!userResponse.success) {
//         throw new Error(userResponse.message || "Failed to create account");
//       }

//       // Then create the coaching company profile
//       const companyResponse = await apiRequest("/api/coaching-companies", {
//         method: "POST",
//         body: {
//           userId: userResponse.data.id,
//           companyName: data.companyName,
//           email: data.email,
//           phoneNumber: data.phoneNumber,
//           address: data.address ? {
//             street: data.address,
//             city: "",
//             state: "",
//             zipCode: "",
//             country: "",
//           } : undefined,
//           description: data.description,
//           website: data.website || undefined,
//         },
//       });

//       if (!companyResponse.success) {
//         throw new Error(companyResponse.message || "Failed to create company profile");
//       }

//       toast({
//         title: "Registration successful!",
//         description: "Your coaching company account has been created. You can now log in.",
//       });

//       setLocation("/login");
//     } catch (error: any) {
//       toast({
//         title: "Registration failed",
//         description: error.message || "An error occurred during registration",
//         variant: "destructive",
//       });
//     } finally {
//       setIsSubmitting(false);
//     }
//   };

//   return (
//     <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
//       <Card className="w-full max-w-2xl">
//         <CardHeader className="text-center">
//           <div className="flex items-center justify-center mb-4">
//             <Building className="h-12 w-12 text-blue-600" />
//           </div>
//           <CardTitle className="text-3xl font-bold text-gray-900">
//             Register Your Coaching Company
//           </CardTitle>
//           <CardDescription className="text-lg text-gray-600">
//             Join A3CEND as a coaching company and start managing your coaches and clients
//           </CardDescription>
//         </CardHeader>
//         <CardContent>
//           <Form {...form}>
//             <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
//               <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
//                 <FormField
//                   control={form.control}
//                   name="companyName"
//                   render={({ field }) => (
//                     <FormItem>
//                       <FormLabel className="flex items-center gap-2">
//                         <Building className="h-4 w-4" />
//                         Company Name
//                       </FormLabel>
//                       <FormControl>
//                         <Input placeholder="Enter your company name" {...field} />
//                       </FormControl>
//                       <FormMessage />
//                     </FormItem>
//                   )}
//                 />

//                 <FormField
//                   control={form.control}
//                   name="email"
//                   render={({ field }) => (
//                     <FormItem>
//                       <FormLabel className="flex items-center gap-2">
//                         <Mail className="h-4 w-4" />
//                         Email Address
//                       </FormLabel>
//                       <FormControl>
//                         <Input type="email" placeholder="company@example.com" {...field} />
//                       </FormControl>
//                       <FormMessage />
//                     </FormItem>
//                   )}
//                 />

//                 <FormField
//                   control={form.control}
//                   name="phoneNumber"
//                   render={({ field }) => (
//                     <FormItem>
//                       <FormLabel className="flex items-center gap-2">
//                         <Phone className="h-4 w-4" />
//                         Phone Number
//                       </FormLabel>
//                       <FormControl>
//                         <Input placeholder="+1 (555) 123-4567" {...field} />
//                       </FormControl>
//                       <FormMessage />
//                     </FormItem>
//                   )}
//                 />

//                 <FormField
//                   control={form.control}
//                   name="website"
//                   render={({ field }) => (
//                     <FormItem>
//                       <FormLabel>Website</FormLabel>
//                       <FormControl>
//                         <Input placeholder="https://your-company.com" {...field} />
//                       </FormControl>
//                       <FormMessage />
//                     </FormItem>
//                   )}
//                 />
//               </div>

//               <FormField
//                 control={form.control}
//                 name="address"
//                 render={({ field }) => (
//                   <FormItem>
//                     <FormLabel className="flex items-center gap-2">
//                       <MapPin className="h-4 w-4" />
//                       Address
//                     </FormLabel>
//                     <FormControl>
//                       <Input placeholder="123 Main St, City, State, ZIP" {...field} />
//                     </FormControl>
//                     <FormMessage />
//                   </FormItem>
//                 )}
//               />

//               <FormField
//                 control={form.control}
//                 name="description"
//                 render={({ field }) => (
//                   <FormItem>
//                     <FormLabel>Company Description</FormLabel>
//                     <FormControl>
//                       <Textarea
//                         placeholder="Tell us about your coaching company..."
//                         rows={3}
//                         {...field}
//                       />
//                     </FormControl>
//                     <FormDescription>
//                       Describe your coaching services, expertise, and what makes your company unique.
//                     </FormDescription>
//                     <FormMessage />
//                   </FormItem>
//                 )}
//               />

//               <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
//                 <FormField
//                   control={form.control}
//                   name="password"
//                   render={({ field }) => (
//                     <FormItem>
//                       <FormLabel>Password</FormLabel>
//                       <FormControl>
//                         <Input type="password" placeholder="Enter password" {...field} />
//                       </FormControl>
//                       <FormDescription>
//                         Must be at least 8 characters long
//                       </FormDescription>
//                       <FormMessage />
//                     </FormItem>
//                   )}
//                 />

//                 <FormField
//                   control={form.control}
//                   name="confirmPassword"
//                   render={({ field }) => (
//                     <FormItem>
//                       <FormLabel>Confirm Password</FormLabel>
//                       <FormControl>
//                         <Input type="password" placeholder="Confirm password" {...field} />
//                       </FormControl>
//                       <FormMessage />
//                     </FormItem>
//                   )}
//                 />
//               </div>

//               <Button
//                 type="submit"
//                 className="w-full bg-blue-600 hover:bg-blue-700"
//                 disabled={isSubmitting}
//               >
//                 {isSubmitting ? "Creating Account..." : "Create Coaching Company Account"}
//               </Button>
//             </form>
//           </Form>

//           <div className="mt-6 text-center">
//             <p className="text-sm text-gray-600">
//               Already have an account?{" "}
//               <Link href="/login" className="text-blue-600 hover:text-blue-800 font-medium">
//                 Sign in here
//               </Link>
//             </p>
//           </div>
//         </CardContent>
//       </Card>
//     </div>
//   );
// }

import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { insertUserSchema } from "@shared/schema";
import {
  Building,
  Users,
  Mail,
  Phone,
  MapPin,
  Loader2,
  ChevronRight,
  LineChart,
  BrainCircuit,
  Sparkles,
  AlertCircle,
  Eye,
  EyeOff,
  UserCheck,
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
const urlRegex =
  /^(https?:\/\/)?(www\.)?([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}(\/.*)?$/;

// Company registration schema
const companyRegisterSchema = z
  .object({
    companyName: z.string().min(1, "Company name is required"),
    email: z.string().email("Valid email is required"),
    phoneNumber: z.string().optional(),
    address: z.string().optional(),
    description: z.string().optional(),
    // website: z.string().url("Must be a valid URL").optional().or(z.literal("")),
    website: z
      .string()
      .regex(urlRegex, "Must be a valid website URL e.g https://company.com")
      .optional()
      .or(z.literal("")),
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  });
const loginSchema = z.object({
  username: z.string().min(1, "Username or email is required"),
  password: z.string().min(1, "Password is required"),
});
type CompanyRegisterFormData = z.infer<typeof companyRegisterSchema>;

export default function CoachingCompanyRegister() {
  const [, setLocation] = useLocation();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState({
    companyLogin: false,
    companyRegister: false,
    companyConfirm: false,
    coachLogin: false,
    coachRegister: false,
  });
  const [companyError, setCompanyError] = useState<{
    login?: string;
    register?: string;
  } | null>(null);
  const { toast } = useToast();

  // Use the auth hook for coach functionality
  const { user, loginMutation, registerMutation } = useAuth();

  // Company registration form
  const companyRegisterForm = useForm<CompanyRegisterFormData>({
    resolver: zodResolver(companyRegisterSchema),
    defaultValues: {
      companyName: "",
      email: "",
      phoneNumber: "",
      address: "",
      description: "",
      website: "",
      password: "",
      confirmPassword: "",
    },
  });

  // Coach forms using the auth hook schemas
  const coachLoginForm = useForm({
    resolver: zodResolver(
      insertUserSchema.pick({ username: true, password: true }),
    ),
    defaultValues: { username: "", password: "" },
  });
  const companyLoginForm = useForm({
    resolver: zodResolver(
      insertUserSchema.pick({ username: true, password: true }),
    ),
    defaultValues: { username: "", password: "" },
  });

  const coachRegisterForm = useForm({
    resolver: zodResolver(insertUserSchema),
    defaultValues: {
      username: "",
      password: "",
      displayName: "",
      email: "",
      userType: "coach" as "learner" | "coach" | "admin",
      passwordChangeRequired: true,
      company: "",
      department: "",
      jobTitle: "",
    },
  });

  // Handle user redirect after successful auth
  useEffect(() => {
    if (user) {
      switch (user.userType) {
        case "learner":
          navigate("/dashboard");
          break;
        case "coach":
          navigate("/coach-dashboard");
          break;
        case "admin":
          navigate("/admin");
          break;
        case "coaching_company":
          navigate("/coaching-company/dashboard");
          break;
        default:
          navigate("/dashboard");
      }
    }
  }, [user, navigate]);

  const togglePasswordVisibility = (field: keyof typeof showPassword) => {
    setShowPassword((prev) => ({ ...prev, [field]: !prev[field] }));
  };

  const onCompanyLogin = async (data: {
    username: string;
    password: string;
  }) => {
    setIsSubmitting(true);
    setCompanyError((prev) => ({ ...prev, login: undefined }));

    try {
      const response = await apiRequest("/api/login", {
        method: "POST",
        body: data,
      });

      console.log("Login response:", response);
      if (!response.success) {
        throw new Error(response.message || "Login failed");
      }

      toast({
        title: "Login successful!",
        description: "Welcome back to your coaching company dashboard.",
      });

      navigate("/coaching-company/dashboard");
    } catch (error: any) {
      setCompanyError((prev) => ({
        ...prev,
        login: "Invalid username or password. Please try again.",
      }));
    } finally {
      setIsSubmitting(false);
    }
  };
  const onCompanyRegister = async (data: CompanyRegisterFormData) => {
    setIsSubmitting(true);
    setCompanyError(null);

    try {
      // Generate username from company name
      const username =
        data.companyName
          .toLowerCase()
          .replace(/[^a-z0-9]/g, "")
          .slice(0, 20) + Date.now().toString().slice(-4);

      const userResponse = await registerMutation.mutateAsync({
        username: username,
        email: data.email,
        password: data.password,
        displayName: data.companyName,
        userType: "coaching_company",
      });

      console.log("User response:", userResponse);

      const userId = userResponse.id || userResponse.data?.id;
      if (!userId) {
        throw new Error("Failed to create user account");
      }

      const companyResponse = await apiRequest("/api/coaching-companies", {
        method: "POST",
        body: JSON.stringify({
          userId: userId,
          companyName: data.companyName,
          email: data.email,
          phoneNumber: data.phoneNumber,
          address: data.address
            ? {
                street: data.address,
                city: "",
                state: "",
                zipCode: "",
                country: "",
              }
            : undefined,
          description: data.description,
          website: data.website || undefined,
        }),
      });

      if (!companyResponse.success) {
        throw new Error(
          companyResponse.message || "Failed to create company profile",
        );
      }

      toast({
        title: "Registration successful!",
        description:
          "Your coaching company account has been created. Redirecting to dashboard...",
      });

      navigate("/coaching-company/dashboard");
    } catch (error: any) {
      setCompanyError({
        register: error.message || "Registration failed. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCoachLogin = async (data: {
    username: string;
    password: string;
  }) => {
    try {
      await loginMutation.mutateAsync(data);
    } catch (error) {
      console.error("Login failed:", error);
    }
  };

  const handleCoachRegister = async (data: {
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
    try {
      await registerMutation.mutateAsync(data);
    } catch (error) {
      console.error("Registration failed:", error);
    }
  };

  // Show loading if user is authenticated and redirecting
  if (user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#fa6793]/5 to-white">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-[#fa6793]" />
          <p className="text-gray-600">Redirecting to your dashboard...</p>
        </div>
      </div>
    );
  }

  console.log("loginMutation.error", loginMutation.error);
  console.log("loginMutation.error message", loginMutation.error?.message);

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-gradient-to-br from-[#fa6793]/5 to-white">
      {/* Left Section - Value Proposition */}
      <div className="md:w-1/2 p-10 flex flex-col justify-center bg-white">
        <div className="max-w-lg mx-auto">
          <div className="mb-10">
            <div className="mb-6">
              <img
                src="https://lh3.googleusercontent.com/pw/AP1GczPiVp-V_m4N8vViS6JQcVgjjaupX3HT3t9CMSHknMZxarntvAg_lwXxs5DpIDAArJ9713M60mBLXfj0_dTJN_nFvxoY5L70eiCoonNyCxvcewUyX2aq=w2400"
                alt="A3CEND"
                className="h-20 mb-4"
              />
              <h1 className="text-5xl font-bold text-[#fa6793] leading-tight">
                SPACE
              </h1>
            </div>
            <p className="text-xl text-gray-600 my-6">
              Join A3CEND as a coaching professional with AI powered careers
              transformation through personalized development.
            </p>
          </div>

          <div className="space-y-6">
            <div className="flex items-start gap-4">
              <div className="bg-[#fa6793]/10 p-3 rounded-xl">
                <Building className="h-6 w-6 text-[#fa6793]" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-[#fa6793]">
                  Coach Management
                </h3>
                <p className="text-gray-600 mt-1">
                  Manage your coaching team, track client progress, and grow
                  your business.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="bg-[#04aac4]/10 p-3 rounded-xl">
                <UserCheck className="h-6 w-6 text-[#04aac4]" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-[#fa6793]">
                  Digital Coaching Tools
                </h3>
                <p className="text-gray-600 mt-1">
                  Connect with clients and deliver impactful coaching
                  experiences.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="bg-[#fa6793]/10 p-3 rounded-xl">
                <LineChart className="h-6 w-6 text-[#fa6793]" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-[#fa6793]">
                  Business Management Tools
                </h3>
                <p className="text-gray-600 mt-1">
                  Right business management tools to streamline your operations.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="bg-[#04aac4]/10 p-3 rounded-xl">
                <BrainCircuit className="h-6 w-6 text-[#04aac4]" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-[#fa6793]">
                  Analytics & Insights
                </h3>
                <p className="text-gray-600 mt-1">
                  Track progress and measure the impact of your coaching
                  programs.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Section - Authentication */}
      <div className="md:w-1/2 p-10 flex items-center justify-center relative overflow-hidden">
        {/* Background Image with Blue Overlay */}
        <div
          className="absolute inset-0 bg-cover"
          style={{
            backgroundImage: "url('/coach-background-new.png')",
            backgroundPosition: "center center",
            backgroundSize: "cover",
          }}
        />
        <div className="absolute inset-0 bg-[#fa6793]/40" />

        {/* Abstract background pattern overlay */}
        <div className="absolute inset-0 opacity-20">
          <div className="absolute top-10 right-10 w-40 h-40 rounded-full bg-[#04aac4]/30" />
          <div className="absolute bottom-20 left-20 w-60 h-60 rounded-full bg-[#04aac4]/20" />
          <div className="absolute top-1/2 left-1/4 w-20 h-20 rounded-full bg-[#04aac4]/30" />
        </div>

        <div className="relative z-10 w-full max-w-md">
          <div className="text-white mb-8 text-center">
            <h2 className="text-3xl font-bold">Welcome</h2>
            <p className="mt-2 text-white/80">
              Join our coaching community or access your account
            </p>
          </div>

          <Card className="border-0 shadow-xl bg-white/10 backdrop-blur-md">
            <CardContent className="pt-6">
              <Tabs defaultValue="company-register">
                <TabsList className="grid w-full grid-cols-2 mb-6 bg-white/20">
                  <TabsTrigger
                    value="company-register"
                    className="data-[state=active]:bg-white data-[state=active]:text-[#fa6793] data-[state=inactive]:text-white/90 data-[state=active]:shadow-none py-3 text-sm"
                  >
                    Company
                  </TabsTrigger>
                  <TabsTrigger
                    value="coach-register"
                    className="data-[state=active]:bg-white data-[state=active]:text-[#fa6793] data-[state=inactive]:text-white/90 data-[state=active]:shadow-none py-3 text-sm"
                  >
                    Coach
                  </TabsTrigger>
                </TabsList>

                {/* Company Tab */}
                <TabsContent value="company-register">
                  <div className="space-y-6">
                    {/* <div className="text-center">
                      <h3 className="text-xl font-semibold text-white mb-2">
                        Register Your Company
                      </h3>
                      <p className="text-white/80 text-sm">
                        Create your coaching company account
                      </p>
                    </div> */}
                    <Tabs defaultValue="company-login">
                      <TabsList className="grid w-full grid-cols-2 mb-4 bg-white/10">
                        <TabsTrigger
                          value="company-login"
                          className="data-[state=active]:bg-white/30 data-[state=active]:text-white data-[state=inactive]:text-white/70 py-2 text-sm"
                        >
                          Login
                        </TabsTrigger>
                        <TabsTrigger
                          value="company-signup"
                          className="data-[state=active]:bg-white/30 data-[state=active]:text-white data-[state=inactive]:text-white/70 py-2 text-sm"
                        >
                          Sign Up
                        </TabsTrigger>
                      </TabsList>

                      <TabsContent value="company-login">
                        <Form {...coachLoginForm}>
                          <form
                            onSubmit={coachLoginForm.handleSubmit(
                              handleCoachLogin,
                            )}
                            className="space-y-4"
                          >
                            <FormField
                              control={coachLoginForm.control}
                              name="username"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel className="text-white font-medium">
                                    Username or Email
                                  </FormLabel>
                                  <FormControl>
                                    <Input
                                      {...field}
                                      className="h-11 bg-white/20 border-0 text-white placeholder:text-white/60 focus-visible:ring-white/30"
                                      placeholder="Enter username or email"
                                    />
                                  </FormControl>
                                  <FormMessage className="text-red-200" />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={coachLoginForm.control}
                              name="password"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel className="text-white font-medium">
                                    Password
                                  </FormLabel>
                                  <FormControl>
                                    <div className="relative">
                                      <Input
                                        {...field}
                                        type={
                                          showPassword.coachLogin
                                            ? "text"
                                            : "password"
                                        }
                                        className="h-11 bg-white/20 border-0 text-white placeholder:text-white/60 focus-visible:ring-white/30 pr-10"
                                        placeholder="Enter password"
                                      />
                                      <button
                                        type="button"
                                        onClick={() =>
                                          togglePasswordVisibility("coachLogin")
                                        }
                                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-white/70 hover:text-white"
                                      >
                                        {showPassword.coachLogin ? (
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
                            {loginMutation.error && (
                              <Alert className="bg-red-500/20 border-red-500/50 text-white">
                                <AlertCircle className="h-4 w-4 text-white" />
                                <AlertDescription className="text-sm">
                                  {loginMutation.error?.message ||
                                    "Invalid username or password. Please try again"}
                                </AlertDescription>
                              </Alert>
                            )}
                            <Button
                              type="submit"
                              className="w-full h-11 bg-[#fa6793] text-white hover:bg-[#fa6793]/90 group"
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
                      <TabsContent value="company-signup">
                        <Form {...companyRegisterForm}>
                          <form
                            onSubmit={companyRegisterForm.handleSubmit(
                              onCompanyRegister,
                            )}
                            className="space-y-4"
                          >
                            <FormField
                              control={companyRegisterForm.control}
                              name="companyName"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel className="text-white font-medium flex items-center gap-2">
                                    <Building className="h-4 w-4" />
                                    Company Name
                                  </FormLabel>
                                  <FormControl>
                                    <Input
                                      {...field}
                                      className="h-11 bg-white/20 border-0 text-white placeholder:text-white/60 focus-visible:ring-white/30"
                                      placeholder="Enter company name"
                                    />
                                  </FormControl>
                                  <FormMessage className="text-red-200" />
                                </FormItem>
                              )}
                            />

                            <FormField
                              control={companyRegisterForm.control}
                              name="email"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel className="text-white font-medium flex items-center gap-2">
                                    <Mail className="h-4 w-4" />
                                    Email
                                  </FormLabel>
                                  <FormControl>
                                    <Input
                                      {...field}
                                      type="email"
                                      className="h-11 bg-white/20 border-0 text-white placeholder:text-white/60 focus-visible:ring-white/30"
                                      placeholder="company@example.com"
                                    />
                                  </FormControl>
                                  <FormMessage className="text-red-200" />
                                </FormItem>
                              )}
                            />

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <FormField
                                control={companyRegisterForm.control}
                                name="phoneNumber"
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel className="text-white font-medium flex items-center gap-2">
                                      <Phone className="h-4 w-4" />
                                      Phone
                                    </FormLabel>
                                    <FormControl>
                                      <Input
                                        {...field}
                                        className="h-11 bg-white/20 border-0 text-white placeholder:text-white/60 focus-visible:ring-white/30"
                                        placeholder="+1 (555) 123-4567"
                                      />
                                    </FormControl>
                                    <FormMessage className="text-red-200" />
                                  </FormItem>
                                )}
                              />
                              <FormField
                                control={companyRegisterForm.control}
                                name="website"
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel className="text-white font-medium flex items-center gap-2">
                                      <Phone className="h-4 w-4" />
                                      Website
                                    </FormLabel>
                                    <FormControl>
                                      <Input
                                        {...field}
                                        className="h-11 bg-white/20 border-0 text-white placeholder:text-white/60 focus-visible:ring-white/30"
                                        placeholder="https://company.com"
                                      />
                                    </FormControl>
                                    <FormMessage className="text-red-200" />
                                  </FormItem>
                                )}
                              />
                            </div>

                            <FormField
                              control={companyRegisterForm.control}
                              name="address"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel className="text-white font-medium flex items-center gap-2">
                                    <MapPin className="h-4 w-4" />
                                    Address
                                  </FormLabel>
                                  <FormControl>
                                    <Input
                                      {...field}
                                      className="h-11 bg-white/20 border-0 text-white placeholder:text-white/60 focus-visible:ring-white/30"
                                      placeholder="123 Main St, City, State, ZIP"
                                    />
                                  </FormControl>
                                  <FormMessage className="text-red-200" />
                                </FormItem>
                              )}
                            />

                            <FormField
                              control={companyRegisterForm.control}
                              name="description"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel className="text-white font-medium">
                                    Description
                                  </FormLabel>
                                  <FormControl>
                                    <Textarea
                                      {...field}
                                      className="bg-white/20 border-0 text-white placeholder:text-white/60 focus-visible:ring-white/30 resize-none"
                                      placeholder="Brief description of your company..."
                                      rows={3}
                                    />
                                  </FormControl>
                                  <FormMessage className="text-red-200" />
                                </FormItem>
                              )}
                            />

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <FormField
                                control={companyRegisterForm.control}
                                name="password"
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel className="text-white font-medium">
                                      Password
                                    </FormLabel>
                                    <FormControl>
                                      <div className="relative">
                                        <Input
                                          {...field}
                                          type={
                                            showPassword.companyRegister
                                              ? "text"
                                              : "password"
                                          }
                                          className="h-11 bg-white/20 border-0 text-white placeholder:text-white/60 focus-visible:ring-white/30 pr-10"
                                          placeholder="Create password"
                                        />
                                        <button
                                          type="button"
                                          onClick={() =>
                                            togglePasswordVisibility(
                                              "companyRegister",
                                            )
                                          }
                                          className="absolute right-3 top-1/2 transform -translate-y-1/2 text-white/70 hover:text-white"
                                        >
                                          {showPassword.companyRegister ? (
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

                              <FormField
                                control={companyRegisterForm.control}
                                name="confirmPassword"
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel className="text-white font-medium">
                                      Confirm Password
                                    </FormLabel>
                                    <FormControl>
                                      <div className="relative">
                                        <Input
                                          {...field}
                                          type={
                                            showPassword.companyConfirm
                                              ? "text"
                                              : "password"
                                          }
                                          className="h-11 bg-white/20 border-0 text-white placeholder:text-white/60 focus-visible:ring-white/30 pr-10"
                                          placeholder="Confirm password"
                                        />
                                        <button
                                          type="button"
                                          onClick={() =>
                                            togglePasswordVisibility(
                                              "companyConfirm",
                                            )
                                          }
                                          className="absolute right-3 top-1/2 transform -translate-y-1/2 text-white/70 hover:text-white"
                                        >
                                          {showPassword.companyConfirm ? (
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
                            </div>

                            {companyError?.register && (
                              <Alert className="bg-red-500/20 border-red-500/50 text-white">
                                <AlertCircle className="h-4 w-4 text-white" />
                                <AlertDescription className="text-sm">
                                  {companyError.register}
                                </AlertDescription>
                              </Alert>
                            )}

                            <Button
                              type="submit"
                              className="w-full h-11 bg-[#fa6793] text-white hover:bg-[#fa6793]/90 group"
                              disabled={isSubmitting}
                            >
                              {isSubmitting ? (
                                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                              ) : null}
                              Create Company Account
                              <ChevronRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
                            </Button>
                          </form>
                        </Form>
                      </TabsContent>
                    </Tabs>
                  </div>
                </TabsContent>

                {/* Coach Tab */}
                <TabsContent value="coach-register">
                  <Tabs defaultValue="coach-login">
                    <TabsList className="grid w-full grid-cols-2 mb-4 bg-white/10">
                      <TabsTrigger
                        value="coach-login"
                        className="data-[state=active]:bg-white/30 data-[state=active]:text-white data-[state=inactive]:text-white/70 py-2 text-sm"
                      >
                        Login
                      </TabsTrigger>
                      <TabsTrigger
                        value="coach-signup"
                        className="data-[state=active]:bg-white/30 data-[state=active]:text-white data-[state=inactive]:text-white/70 py-2 text-sm"
                      >
                        Sign Up
                      </TabsTrigger>
                    </TabsList>

                    <TabsContent value="coach-login">
                      <Form {...coachLoginForm}>
                        <form
                          onSubmit={coachLoginForm.handleSubmit(
                            handleCoachLogin,
                          )}
                          className="space-y-4"
                        >
                          <FormField
                            control={coachLoginForm.control}
                            name="username"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-white font-medium">
                                  Username or Email
                                </FormLabel>
                                <FormControl>
                                  <Input
                                    {...field}
                                    className="h-11 bg-white/20 border-0 text-white placeholder:text-white/60 focus-visible:ring-white/30"
                                    placeholder="Enter username or email"
                                  />
                                </FormControl>
                                <FormMessage className="text-red-200" />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={coachLoginForm.control}
                            name="password"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-white font-medium">
                                  Password
                                </FormLabel>
                                <FormControl>
                                  <div className="relative">
                                    <Input
                                      {...field}
                                      type={
                                        showPassword.coachLogin
                                          ? "text"
                                          : "password"
                                      }
                                      className="h-11 bg-white/20 border-0 text-white placeholder:text-white/60 focus-visible:ring-white/30 pr-10"
                                      placeholder="Enter password"
                                    />
                                    <button
                                      type="button"
                                      onClick={() =>
                                        togglePasswordVisibility("coachLogin")
                                      }
                                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-white/70 hover:text-white"
                                    >
                                      {showPassword.coachLogin ? (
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
                          {loginMutation.error && (
                            <Alert className="bg-red-500/20 border-red-500/50 text-white">
                              <AlertCircle className="h-4 w-4 text-white" />
                              <AlertDescription className="text-sm">
                                {loginMutation.error?.message ||
                                  "Invalid username or password. Please try again."}
                              </AlertDescription>
                            </Alert>
                          )}
                          <Button
                            type="submit"
                            className="w-full h-11 bg-[#fa6793] text-white hover:bg-[#fa6793]/90 group"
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

                    <TabsContent value="coach-signup">
                      <Form {...coachRegisterForm}>
                        <form
                          onSubmit={coachRegisterForm.handleSubmit((data) => {
                            const formattedData = {
                              ...data,
                              userType: "coach" as
                                | "learner"
                                | "coach"
                                | "admin",
                            };
                            handleCoachRegister(formattedData);
                          })}
                          className="space-y-4"
                        >
                          <FormField
                            control={coachRegisterForm.control}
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
                            control={coachRegisterForm.control}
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
                                    className="h-11 bg-white/20 border-0 text-white placeholder:text-white/60 focus-visible:ring-white/30"
                                    placeholder="your.email@example.com"
                                  />
                                </FormControl>
                                <FormMessage className="text-red-200" />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={coachRegisterForm.control}
                            name="username"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-white font-medium">
                                  Username
                                </FormLabel>
                                <FormControl>
                                  <Input
                                    {...field}
                                    className="h-11 bg-white/20 border-0 text-white placeholder:text-white/60 focus-visible:ring-white/30"
                                    placeholder="Choose a username"
                                  />
                                </FormControl>
                                <FormMessage className="text-red-200" />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={coachRegisterForm.control}
                            name="password"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-white font-medium">
                                  Password
                                </FormLabel>
                                <FormControl>
                                  <div className="relative">
                                    <Input
                                      {...field}
                                      type={
                                        showPassword.coachRegister
                                          ? "text"
                                          : "password"
                                      }
                                      className="h-11 bg-white/20 border-0 text-white placeholder:text-white/60 focus-visible:ring-white/30 pr-10"
                                      placeholder="Create password"
                                    />
                                    <button
                                      type="button"
                                      onClick={() =>
                                        togglePasswordVisibility(
                                          "coachRegister",
                                        )
                                      }
                                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-white/70 hover:text-white"
                                    >
                                      {showPassword.coachRegister ? (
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
                          {/* 
                          <FormField
                            control={coachRegisterForm.control}
                            name="company"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-white font-medium">Company (Optional)</FormLabel>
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
                            control={coachRegisterForm.control}
                            name="department"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-white font-medium">Department (Optional)</FormLabel>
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
                            control={coachRegisterForm.control}
                            name="jobTitle"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-white font-medium">Job Title (Optional)</FormLabel>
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
                          /> */}

                          {registerMutation.error && (
                            <Alert className="bg-red-500/20 border-red-500/50 text-white">
                              <AlertCircle className="h-4 w-4 text-white" />
                              <AlertDescription className="text-sm">
                                Registration failed. This username or email may
                                already be in use.
                              </AlertDescription>
                            </Alert>
                          )}

                          <Button
                            type="submit"
                            className="w-full h-11 bg-[#fa6793] text-white hover:bg-[#fa6793]/90 group"
                            disabled={registerMutation.isPending}
                          >
                            {registerMutation.isPending ? (
                              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                            ) : null}
                            Create Coach Account
                            <ChevronRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
                          </Button>
                        </form>
                      </Form>
                    </TabsContent>
                  </Tabs>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          {/* Link back to main auth page */}
          <div className="mt-6 text-center">
            <p className="text-white/80 text-sm">
              Looking for learner access?{" "}
              <Link
                to="/auth"
                className="text-[#fa6793] hover:text-[#fa6793]/80 font-medium underline"
              >
                Go to main login
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
