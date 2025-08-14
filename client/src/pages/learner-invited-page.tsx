import { useEffect, useState } from "react";
import {
  useLocation,
  Link,
  useSearchParams,
  useParams,
} from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
function isUUID(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}
export default function LearnerInvitedPage() {
  const [, setLocation] = useLocation();
  const params = useParams();
  const { user, isLoading: userLoading } = useAuth();
  const [searchParams] = useSearchParams();
  const inviteId = params?.inviteId;
 
  const InviteSchema = z.object({
    email: z.string().email(),
    name: z.string().optional(),
    message: z.string().optional(),
  });

  type InviteFormValues = z.infer<typeof InviteSchema>;
  const [open, setOpen] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const { toast } = useToast();
  const form = useForm<InviteFormValues>({
    resolver: zodResolver(InviteSchema),
    defaultValues: {
      email: "",
      name: "",
      message: "",
    },
  });
  const fetchInvitedData = async () => {
 
    const res = await fetch(`/api/coach-learner-invites/${inviteId}`);
    const data = await res.json();
    if (!data.success) {
      toast({
        title: "Failed to fetch invited data",
        description: data?.error || data?.message ||"",
        variant: "destructive",
      });
      setLocation("/");
      throw new Error(invitedData?.error ||invitedData?.message || "Failed to fetch invited data");
    }
    return data.data;
  };
  const {
    data: invitedData,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["/api/coach-learner-invites", inviteId],
    queryFn: fetchInvitedData,
    enabled: !!inviteId&&!!user,
  });

  useEffect(() => {
    if (userLoading) return;
    if (!user) {
      setLocation(`/auth?redirect=${window.location.pathname}`);
      return;
    }
    if (invitedData) {
    
      if (invitedData.email !== user?.email) {
        toast({
          title: "Invite mismatch",
          description: "This invite is not for you",
          variant: "destructive",
        });
        setLocation("/");
        return;
      }
      form.setValue("email", invitedData?.email || "");
      form.setValue("name", invitedData?.name || "");
      form.setValue("message", invitedData?.message || "");
    }
  }, [invitedData, userLoading]);

  const onSubmit = async (data: InviteFormValues) => {
    try {
      setIsSending(true);
      const res = await fetch(`/api/coach-learner-invites/${inviteId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          status: "accepted",
          learnerId: user?.id,
          email: data.email,
          name: data.name || invitedData?.name,
          inviteId: inviteId,
        }),
      });

      const updatedData = await res.json();
      if (res.ok) {
        setOpen(false);
        form.reset();
        if (updatedData.success) {
          toast({
            title: "Invite accepted",
            description: updatedData?.message || "",
            variant: "default",
          });
          setLocation("/");
        } else {
          toast({
            title: "Failed to accept invite",
            description: updatedData?.error || "",
            variant: "destructive",
          });
        }
      } else {
        toast({
          title: "Failed to accept invite",
          description: updatedData?.error || updatedData?.message || "",
          variant: "destructive",
        });
        console.error("Failed to send invite");
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to send invite",
        variant: "destructive",
      });
    } finally {
      setIsSending(false);
    }
  };

  if (isLoading || userLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }
  console.log('invitedData',invitedData)

   return (
    <div className="min-h-screen flex flex-col md:flex-row bg-gradient-to-br from-[#04aac4]/5 to-white">
      {/* Left Section - Value Proposition */}
      <div className="md:w-1/2 p-10 flex flex-col justify-center bg-white">
        <div className="max-w-lg mx-auto">
          <div className="mb-10">
            <div
              className="mb-4 cursor-pointer"
              onClick={() => {
                setLocation("/");
              }}
            >
              <img
                src="https://lh3.googleusercontent.com/pw/AP1GczPiVp-V_m4N8vViS6JQcVgjjaupX3HT3t9CMSHknMZxarntvAg_lwXxs5DpIDAArJ9713M60mBLXfj0_dTJN_nFvxoY5L70eiCoonNyCxvcewUyX2aq=w2400"
                alt="A3CEND"
                className="h-20 mb-6"
              />
            </div>
            <h1 className="text-5xl font-bold text-[#028096] leading-tight mb-4">
              <span className="block mt-2">Development Portal</span>
            </h1>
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
            <h2 className="text-2xl font-bold">
              {invitedData?.coach?.name || "Coach"} has invited you
            </h2>
            {invitedData?.status !== "accepted" && (
              <p className="mt-2 text-white/80">
                Accept the invitation to access your personalized learning
              </p>
            )}
          </div>

          <Card className="border-0 shadow-xl bg-white/10 backdrop-blur-md">
            <CardContent className="pt-6">
              {invitedData?.status === "accepted" &&invitedData?.learnerId? (
                <div className="flex flex-col items-center justify-center gap-4">
                  <p className="text-lg text-white">
                    You've already accepted this invite
                  </p>
                  <Button
                    className="font-medium"
                    onClick={() => setLocation("/")}
                    variant="secondary"
                  >
                    Go Home
                  </Button>
                </div>
              ) : (
                <Form {...form}>
                  <form
                    onSubmit={form.handleSubmit(onSubmit)}
                    className="space-y-4"
                  >
                    <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-white font-medium">
                            Email
                          </FormLabel>
                          <FormControl>
                            <Input
                              className="h-11 bg-white/20 border-0 text-white placeholder:text-white/60 focus-visible:ring-white/30"
                              placeholder="name@example.com"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-white font-medium">
                            Name{" "}
                          </FormLabel>
                          <FormControl>
                            <Input
                              className="h-11 bg-white/20 border-0 text-white placeholder:text-white/60 focus-visible:ring-white/30"
                              placeholder="Your name"
                              {...field}
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    {form.watch("message") && (
                      <FormField
                        control={form.control}
                        name="message"
                        disabled={true}
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-white font-medium">
                              Message{" "}
                            </FormLabel>
                            <FormControl>
                              <Textarea
                                className="bg-white/20 border-0 text-white placeholder:text-white/60 focus-visible:ring-white/30"
                                placeholder="Message from coach…"
                                {...field}
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                    )}
                    <Button
                      type="submit"
                      className="w-full font-medium"
                      disabled={isSending}
                    >
                      Accept Invite
                      {isSending && <LoadingSpinner className="ml-2" />}
                    </Button>
                  </form>
                </Form>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
