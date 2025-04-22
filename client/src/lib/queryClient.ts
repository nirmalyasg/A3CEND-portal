import { QueryClient, QueryFunction } from "@tanstack/react-query";

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    const text = (await res.text()) || res.statusText;
    throw new Error(`${res.status}: ${text}`);
  }
}

export async function apiRequest(
  url: string,
  options: {
    method?: string;
    headers?: Record<string, string>;
    body?: string | FormData;
  } = {}
): Promise<any> {
  const res = await fetch(url, {
    method: options.method || 'GET',
    headers: {
      ...(options.body && !(options.body instanceof FormData) ? { "Content-Type": "application/json" } : {}),
      ...(options.headers || {})
    },
    body: options.body,
    credentials: "include",
  });

  await throwIfResNotOk(res);
  const contentType = res.headers.get('content-type');
  if (contentType && contentType.includes('application/json')) {
    return await res.json();
  }
  return await res.text();
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    try {
      console.log(`Fetching ${queryKey[0]}`);
      const res = await fetch(queryKey[0] as string, {
        credentials: "include",
        headers: {
          "Accept": "application/json",
          "Content-Type": "application/json",
        }
      });

      if (unauthorizedBehavior === "returnNull" && res.status === 401) {
        return null;
      }

      await throwIfResNotOk(res);
      
      // Check Content-Type header
      const contentType = res.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        try {
          console.log(`Successfully fetched JSON from ${queryKey[0]}`);
          return await res.json();
        } catch (jsonError) {
          console.error(`Error parsing JSON from ${queryKey[0]}:`, jsonError);
          const text = await res.text();
          console.error(`Response text: ${text.substring(0, 200)}...`);
          throw new Error(`Invalid JSON response: ${jsonError}`);
        }
      } else {
        // Not a JSON response, log and throw error
        const text = await res.text();
        console.error(`Non-JSON response from ${queryKey[0]} (${contentType}): ${text.substring(0, 200)}...`);
        throw new Error(`Expected JSON response but got ${contentType || 'unknown content type'}`);
      }
    } catch (error) {
      console.error(`Error in query function for ${queryKey[0]}:`, error);
      // Return empty data for minimal development plans endpoints to prevent UI crashes
      if (queryKey[0].includes('/api/minimal-development-plans/user-relevant-skills')) {
        console.warn(`Returning fallback empty skills array for ${queryKey[0]}`);
        return { success: true, skills: [] };
      }
      if (queryKey[0].includes('/api/minimal-development-plans/user-relevant-learning-paths')) {
        console.warn(`Returning fallback empty learning paths array for ${queryKey[0]}`);
        return { success: true, learningPaths: [], assignedLearningPathIds: [] };
      }
      throw error;
    }
  };

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: Infinity,
      retry: false,
    },
    mutations: {
      retry: false,
    },
  },
});