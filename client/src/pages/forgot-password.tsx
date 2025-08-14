import { useState } from 'react';
import { useLocation } from "wouter";
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';

// Form schema for password reset request
const forgotPasswordSchema = z.object({
  identifier: z.string().min(1, 'Please enter your username or email')
});

type FormData = z.infer<typeof forgotPasswordSchema>;

const ForgotPasswordPage = () => {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const form = useForm<FormData>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      identifier: '',
    },
  });

  const onSubmit = async (data: FormData) => {
    setIsLoading(true);
    setError(null);

    try {
      const identifier = data.identifier;
      const isEmail = identifier.includes('@');
      
      // Log what type of identifier we're using
      console.log(`Requesting password reset for ${isEmail ? 'email' : 'username'}: ${identifier}`);
      
      const payload = isEmail 
        ? { email: identifier } 
        : { username: identifier };

      const response = await apiRequest('/api/request-password-reset', {
        method: 'POST',
        body: JSON.stringify(payload),
        headers: {
          'Content-Type': 'application/json'
        }
      });

      if (response.success) {
        setIsSubmitted(true);
        toast({
          title: 'Recovery Email Sent',
          description: 'If an account with this information exists, a password reset link has been sent to the associated email address.',
          variant: 'default',
        });
      } else {
        // More detailed error handling
        if (response.message && response.message.includes('send password reset email')) {
          // Email sending error
          setError('We were unable to send the reset email. Please try again later or contact support.');
          toast({
            title: 'Email Delivery Issue',
            description: 'There was a problem sending the email. Please check with your administrator.',
            variant: 'destructive',
          });
        } else {
          // Other API errors
          setError(response.message || 'An error occurred. Please try again later.');
        }
      }
    } catch (err) {
      setError('An error occurred while processing your request. Please try again later.');
      console.error('Password reset request error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Reset Your Password</CardTitle>
          <CardDescription>
            Enter your username or email address to receive a password reset link.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isSubmitted ? (
            <div className="text-center py-4">
              <p className="text-green-600 mb-6">
                If an account exists with the provided information, a password reset link has been sent to the associated email address. 
                Please check your inbox and follow the instructions in the email.
              </p>
              <p className="text-gray-500 mb-4">
                The reset link will expire in 24 hours.
              </p>
              <Button onClick={() => setLocation('/auth')}>
                Return to Login
              </Button>
            </div>
          ) : (
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="identifier"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Username or Email</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="Enter your username or email"
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {error && (
                  <div className="text-red-500 text-sm p-2 bg-red-50 rounded border border-red-200">
                    {error}
                  </div>
                )}

                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Sending...
                    </>
                  ) : (
                    'Send Reset Link'
                  )}
                </Button>
              </form>
            </Form>
          )}
        </CardContent>
        <CardFooter className="flex justify-center">
          <Button variant="link" onClick={() => setLocation('/auth')}>
            Return to Login
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
};

export default ForgotPasswordPage;