import React, { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Progress } from "@/components/ui/progress";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAvatars } from "@/hooks/use-avatars";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
export const avatarData = [
  {
    id: "Dexter_Lawyer_Sitting_public",
    name: "Dexter",
    ethnicity: "American",
    gender: "Male",
    role: "Manager",
    image:
      "https://files2.heygen.ai/avatar/v3/e20ac0c902184ff793e75ae4e139b7dc_45600/preview_target.webp",
  },
  {
    id: "Elenora_IT_Sitting_public",
    name: "Elenora",
    ethnicity: "German",
    gender: "Female",
    role: "Manager",
    image:
      "https://files2.heygen.ai/avatar/v3/cbd4a69890a040e6a0d54088e606a559_45610/preview_talk_3.webp",
  },
  {
    id: "June_HR_public",
    name: "June",
    ethnicity: "Asian",
    gender: "Female",
    role: "Manager",
    image:
      "https://files2.heygen.ai/avatar/v3/74447a27859a456c955e01f21ef18216_45620/preview_talk_1.webp",
  },
];

export default function AvatarSelectPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const scenarioId = searchParams.get("scenarioId");
  const [selectedAvatar, setSelectedAvatar] = useState(null);
  const {
    avatarData: avatars,
    isLoading,
    isError,
    page,
    totalPages,
    setPage,
    filters,
    setFilters,
  } = useAvatars();
  const selectAvatar = (avatarId: string) => {
    setSelectedAvatar(avatarId);
  };

  const continueToPreSession = () => {
    if (selectedAvatar) {
      navigate(
        `/avatar/practice/pre-session?scenarioId=${scenarioId}&avatarId=${selectedAvatar}`,
      );
    }
  };

  console.log("avatars", avatars);

  return (
    <ModernDashboardLayout>
      <div className="min-h-screen bg-white">
        <div className="container mx-auto px-6 py-8 max-w-7xl">
          {/* Header */}
          <div className="mb-8">
            <Link
              to="/avatar/practice"
              className="inline-flex items-center text-blue-600 hover:text-blue-700 mb-4 font-medium"
            >
              ← Back to Scenarios
            </Link>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Choose Your Practice Partner
            </h1>
            <p className="text-lg text-gray-600">
              Select an avatar to practice with. Each has a unique personality
              and communication style.
            </p>
          </div>

          {/* Filters */}
          <div className="flex gap-4 mb-6">
            {/* Gender Filter */}
            <div className="flex flex-col">
              <label className="text-sm font-medium text-gray-700 mb-1">Gender</label>
              <Select
                value={filters.gender || "all"}
                onValueChange={(val) =>
                  setFilters({
                    ...filters,
                    gender: val === "all" ? undefined : val,
                  })
                }
              >
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Select Gender" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All</SelectItem>
                  <SelectItem value="male">Male</SelectItem>
                  <SelectItem value="female">Female</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Look Filter */}
            <div className="flex flex-col">
              <label className="text-sm font-medium text-gray-700 mb-1">Look</label>
              <Select
                value={filters.look || "Professional Look"}
                onValueChange={(val) =>
                  setFilters({
                    ...filters,
                    look: val === "all" ? undefined : val,
                  })
                }
              >
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Select Look" />
                </SelectTrigger>
                <SelectContent>
                  {/* <SelectItem value="all">All</SelectItem> */}
                  <SelectItem value="Professional Look">Professional Look</SelectItem>
                  <SelectItem value="Professional Look 2">Professional Look 2</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>


          {/* Avatar Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
            {isLoading ? (
              <div className="col-span-3 flex justify-center items-center py-6 text-gray-500">
                <span className="mr-2">Loading avatars...</span>
                <LoadingSpinner />
              </div>
            ) : isError ? (
              <p className="text-center col-span-3 text-red-500">
                Failed to load avatars. Please try again.
              </p>
            ) : (
              avatars?.map((avatar) => (
                <Card
                  key={avatar.id}
                  className={`group cursor-pointer transition-all duration-200 overflow-hidden ${
                    selectedAvatar === avatar.id
                      ? "border-3 border-blue-500 shadow-xl scale-105 bg-blue-50"
                      : "border-2 border-gray-200 hover:border-blue-300 hover:shadow-lg hover:-translate-y-1"
                  }`}
                  onClick={() => selectAvatar(avatar.id)}
                  role="button"
                  tabIndex={0}
                >
                  <div className="aspect-[3/4] relative bg-gradient-to-br from-gray-50 to-gray-100">
                    <img
                      src={avatar.imageUrl}
                      alt={avatar.name}
                      className="w-full h-full object-cover aspect-[3/4]"
                    />
                    {selectedAvatar === avatar.id && (
                      <div className="absolute top-4 right-4 w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
                        <svg
                          className="w-5 h-5 text-white"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path
                            fillRule="evenodd"
                            d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                            clipRule="evenodd"
                          />
                        </svg>
                      </div>
                    )}
                  </div>

                  <div className="p-6">
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">
                    {avatar?.name?.split(' ').length > 1 ? avatar?.name?.split(' ')[0] : avatar?.name}
                    </h3>
                    <div className="space-y-2">
                      {avatar.role&&   <div className="flex items-center gap-2 text-sm text-gray-600">
                        <span className="w-2 h-2 bg-blue-400 rounded-full"></span>
                        <span>{avatar.role}</span>
                      </div>}
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        {/* <span className="w-2 h-2 bg-green-400 rounded-full capitalize"></span>
                        <span className="capitalize">
                          {avatar.gender}  
                        </span> */}
                      </div>
                    </div>

                    {selectedAvatar === avatar.id && (
                      <div className="mt-4 px-3 py-2 bg-blue-100 rounded-lg">
                        <p className="text-sm font-medium text-blue-800">
                          ✓ Selected
                        </p>
                      </div>
                    )}
                  </div>
                </Card>
              ))
            )}
          </div>

          {/* Pagination */}
          <div className="flex justify-center gap-4 mb-6">
            <Button
              onClick={() => setPage(page - 1)}
              disabled={page === 1}
              className="px-4 py-2"
            >
              Prev
            </Button>
            <span className="px-4 py-2">
              Page {page} of {totalPages}
            </span>
            <Button
              onClick={() => setPage(page + 1)}
              disabled={page === totalPages}
              className="px-4 py-2"
            >
              Next
            </Button>
          </div>

          {/* Continue Button */}
          <div className="flex justify-center">
            {selectedAvatar ? (
              <Button
                color="primary"
                size="lg"
                onClick={continueToPreSession}
                className="px-8 py-4 text-lg font-semibold min-w-[200px]"
              >
                Continue to Setup →
              </Button>
            ) : (
              <Button
                color="primary"
                size="lg"
                disabled
                className="px-8 py-4 text-lg font-semibold min-w-[200px] opacity-50"
              >
                Continue to Setup
              </Button>
            )}
          </div>
        </div>
      </div>
    </ModernDashboardLayout>
  );
}
