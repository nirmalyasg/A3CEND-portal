import { QueryClient, QueryFunction } from "@tanstack/react-query";

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    const text = (await res.text()) || res.statusText;
    throw new Error(`${res.status}: ${text}`);
  }
}

// export async function apiRequest(
//   method: string,
//   url: string,
//   data?: any
// ): Promise<any> {
//   let body = data;

//   // If body is an object (not FormData or string), JSON stringify it
//   if (body && typeof body === 'object' && !(body instanceof FormData)) {
//     body = JSON.stringify(body);
//   }

//   const res = await fetch(url, {
//     method: method,
//     headers: {
//       ...(body && !(data instanceof FormData) ? { "Content-Type": "application/json" } : {}),
//       "Accept": "application/json",
//     },
//     body: body,
//     credentials: "include",
//   });

//   await throwIfResNotOk(res);
//   const contentType = res.headers.get('content-type');
//   if (contentType && contentType.includes('application/json')) {
//     return await res.json();
//   }
//   return await res.text();
// }
export async function apiRequest(
  url: string,
  options: RequestInit= {},
): Promise<any> {
  const { method = "GET", headers = {}, body, ...rest } = options;
  console.log(url,'method',method);
  const finalHeaders: HeadersInit = {
    ...headers,
    Accept: "application/json",
  };

  // Add Content-Type only if body is JSON and not FormData
  if (body && typeof body === "string" && !headers["Content-Type"]) {
    finalHeaders["Content-Type"] = "application/json";
  }

  const res = await fetch(url, {
    method,
    headers: finalHeaders,
    body,
    credentials: "include",
    ...rest,
  });

  await throwIfResNotOk(res);

  const contentType = res.headers.get("content-type");
  if (contentType?.includes("application/json")) {
    return await res.json();
  }

  return await res.text();
}

// Legacy function for backward compatibility
export async function apiRequestLegacy(
  url: string,
  options: {
    method?: string;
    headers?: Record<string, string>;
    body?: any;
  } = {},
): Promise<any> {
  return apiRequest(options.method || "GET", url, options.body);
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
        method: "GET",
        credentials: "include",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
      });

      if (unauthorizedBehavior === "returnNull" && res.status === 401) {
        return null;
      }

      await throwIfResNotOk(res);

      // Check Content-Type header
      const contentType = res.headers.get("content-type");
      if (contentType && contentType.includes("application/json")) {
        try {
          console.log(`Successfully fetched JSON from ${queryKey[0]}`);
          return await res.json();
        } catch (jsonError) {
          console.error(`Error parsing JSON from ${queryKey[0]}:`, jsonError);
          const text = await res.text();
          console.error(`Response text: ${text.substring(0, 200)}...`);

          // Return sensible defaults instead of crashing the application for specific endpoints
          return provideDefaultResponse(queryKey[0] as string);
        }
      } else {
        // Not a JSON response, log and attempt to recover with default values
        const text = await res.text();
        console.error(
          `Non-JSON response from ${queryKey[0]} (${contentType}): ${text.substring(0, 200)}...`,
        );

        // Return sensible defaults instead of crashing the application
        return provideDefaultResponse(queryKey[0] as string);
      }
    } catch (error) {
      console.error(`Error in query function for ${queryKey[0]}:`, error);
      // Return defaults for common endpoints to prevent UI crashes
      return provideDefaultResponse(queryKey[0] as string);
    }
  };

// Helper function to provide default responses for common endpoints
function provideDefaultResponse(endpoint: string): any {
  // Development plans
  if (endpoint.includes("/api/development-plans")) {
    console.warn(
      `Returning fallback empty development plans array for ${endpoint}`,
    );
    return [];
  }

  // Minimal development plans endpoints
  if (
    endpoint.includes("/api/minimal-development-plans/user-relevant-skills")
  ) {
    console.warn(`Returning fallback empty skills array for ${endpoint}`);
    return { success: true, skills: [] };
  }

  if (
    endpoint.includes(
      "/api/minimal-development-plans/user-relevant-learning-paths",
    )
  ) {
    console.warn(
      `Returning fallback empty learning paths array for ${endpoint}`,
    );
    return { success: true, learningPaths: [], assignedLearningPathIds: [] };
  }

  // Learning paths
  if (endpoint.includes("/api/learning-paths/assigned")) {
    console.warn(
      `Returning fallback empty assigned learning paths array for ${endpoint}`,
    );
    return { success: true, data: [] };
  }

  // Profiles
  if (endpoint.includes("/api/profiles")) {
    console.warn(`Returning fallback empty profiles array for ${endpoint}`);
    return { success: true, data: [] };
  }

  // Coaching sessions
  if (endpoint.includes("/api/coaching-sessions")) {
    console.warn(
      `Returning fallback empty coaching sessions array for ${endpoint}`,
    );
    return { success: true, data: [] };
  }

  // Focus areas
  if (endpoint.includes("/api/focus-areas")) {
    console.warn(`Returning fallback empty focus areas array for ${endpoint}`);
    return { success: true, data: [] };
  }

  // Direct notes (session notes)
  if (endpoint.includes("/api/direct-notes")) {
    console.warn(`Returning fallback empty direct notes array for ${endpoint}`);
    return { success: true, data: [] };
  }

  // Check for courses and webinars to provide fallback
  if (endpoint.includes("/api/courses")) {
    console.warn(`Returning fallback empty courses array for ${endpoint}`);
    return { success: true, data: [] };
  }

  if (endpoint.includes("/api/webinars")) {
    console.warn(`Returning fallback empty webinars array for ${endpoint}`);
    return { success: true, data: [] };
  }

  // If no specific fallback is defined, throw the error
  throw new Error(`Failed to fetch data from ${endpoint}`);
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: 0, // Set to 0 so data is always considered stale and needs revalidation
      retry: false,
    },
    mutations: {
      retry: false,
    },
  },
});
