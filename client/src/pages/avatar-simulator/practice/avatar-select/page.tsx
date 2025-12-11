import { useState, useEffect, useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAvatars } from "@/hooks/use-avatars";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { ChevronRight, ChevronLeft, Check, Filter, User } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { useAvatarSession } from "@/contexts/AvatarSessionContext";

export const avatarData = [
  {
    id: "Dexter_Lawyer_Sitting_public",
    name: "Dexter",
    ethnicity: "American",
    gender: "Male",
    role: "Manager",
    image: "https://files2.heygen.ai/avatar/v3/e20ac0c902184ff793e75ae4e139b7dc_45600/preview_target.webp",
  },
  {
    id: "Elenora_IT_Sitting_public",
    name: "Elenora",
    ethnicity: "German",
    gender: "Female",
    role: "Manager",
    image: "https://files2.heygen.ai/avatar/v3/cbd4a69890a040e6a0d54088e606a559_45610/preview_talk_3.webp",
  },
  {
    id: "June_HR_public",
    name: "June",
    ethnicity: "Asian",
    gender: "Female",
    role: "Manager",
    image: "https://files2.heygen.ai/avatar/v3/74447a27859a456c955e01f21ef18216_45620/preview_talk_1.webp",
  },
];

export default function AvatarSelectPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const scenarioId = searchParams.get("scenarioId");
  const [selectedAvatar, setSelectedAvatar] = useState<string | null>(null);
  const avatarSession = useAvatarSession();
  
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

  const shuffledAvatars = useMemo(() => {
    if (!avatars || avatars.length === 0) return [];
    
    // Group avatars by their base name (first name)
    const groupedByName: Record<string, typeof avatars> = {};
    avatars.forEach((avatar) => {
      const baseName = avatar.name?.split(' ')[0] || avatar.name || 'Unknown';
      if (!groupedByName[baseName]) {
        groupedByName[baseName] = [];
      }
      groupedByName[baseName].push(avatar);
    });
    
    // Shuffle each group internally
    Object.values(groupedByName).forEach((group) => {
      for (let i = group.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [group[i], group[j]] = [group[j], group[i]];
      }
    });
    
    // Get all unique names and shuffle them
    const names = Object.keys(groupedByName);
    for (let i = names.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [names[i], names[j]] = [names[j], names[i]];
    }
    
    // Interleave avatars from different groups to maximize diversity
    const result: typeof avatars = [];
    let maxLength = Math.max(...Object.values(groupedByName).map(g => g.length));
    
    for (let i = 0; i < maxLength; i++) {
      for (const name of names) {
        if (groupedByName[name][i]) {
          result.push(groupedByName[name][i]);
        }
      }
    }
    
    return result;
  }, [avatars]);

  useEffect(() => {
    if (avatarSession?.preWarmToken) {
      console.log("Pre-warming token on avatar selection page...");
      avatarSession.preWarmToken();
    }
  }, [avatarSession]);

  const selectAvatar = (avatarId: string) => {
    setSelectedAvatar(avatarId);
  };

  const continueToPreSession = () => {
    if (selectedAvatar) {
      navigate(`/avatar/practice/pre-session?scenarioId=${scenarioId}&avatarId=${selectedAvatar}`);
    }
  };

  return (
    <ModernDashboardLayout>
      <div className="min-h-screen bg-gray-50/50">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 max-w-7xl">
          {/* Header */}
          <div className="mb-6">
            <Link
              to="/avatar/practice"
              className="inline-flex items-center text-gray-500 hover:text-primary mb-4 text-sm font-medium transition-colors"
              data-testid="link-back-scenarios"
            >
              <ChevronRight className="w-4 h-4 rotate-180 mr-1" />
              Back to Scenarios
            </Link>
            
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-gray-900" data-testid="text-page-title">
                  Choose Your Practice Partner
                </h1>
                <p className="text-gray-500 mt-1" data-testid="text-page-subtitle">
                  Select an AI avatar to practice with
                </p>
              </div>

              {/* Selected Avatar Indicator */}
              {selectedAvatar && (
                <div className="flex items-center gap-2 bg-primary/10 text-primary px-4 py-2 rounded-lg">
                  <Check className="w-4 h-4" />
                  <span className="text-sm font-medium">Avatar Selected</span>
                </div>
              )}
            </div>
          </div>

          {/* Filters Section */}
          <div className="bg-white rounded-xl border border-gray-200 p-4 mb-6 shadow-sm">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-gray-400" />
                <span className="text-sm text-gray-500 font-medium">Filters:</span>
              </div>

              {/* Gender Filter */}
              <Select
                value={filters.gender || "all"}
                onValueChange={(val) =>
                  setFilters({
                    ...filters,
                    gender: val === "all" ? undefined : val,
                  })
                }
              >
                <SelectTrigger className="w-36 bg-white" data-testid="select-gender-filter">
                  <SelectValue placeholder="Gender" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Genders</SelectItem>
                  <SelectItem value="male">Male</SelectItem>
                  <SelectItem value="female">Female</SelectItem>
                </SelectContent>
              </Select>

              {/* Ethnicity Filter */}
              <Select
                value={filters.ethnicity || "all"}
                onValueChange={(val) =>
                  setFilters({
                    ...filters,
                    ethnicity: val === "all" ? undefined : val,
                  })
                }
              >
                <SelectTrigger className="w-44 bg-white" data-testid="select-ethnicity-filter">
                  <SelectValue placeholder="Ethnicity" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Ethnicities</SelectItem>
                  <SelectItem value="Indian">Indian</SelectItem>
                  <SelectItem value="Caucasian">Caucasian</SelectItem>
                  <SelectItem value="African-American">African-American</SelectItem>
                  <SelectItem value="East Asian">East Asian</SelectItem>
                  <SelectItem value="Middle Eastern">Middle Eastern</SelectItem>
                  <SelectItem value="Latinx">Latinx</SelectItem>
                  <SelectItem value="Southeast Asian">Southeast Asian</SelectItem>
                  <SelectItem value="Mediterranean">Mediterranean</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Avatar Grid */}
          {isLoading ? (
            <div className="flex justify-center items-center py-20">
              <div className="text-center">
                <LoadingSpinner />
                <p className="text-gray-500 mt-4">Loading avatars...</p>
              </div>
            </div>
          ) : isError ? (
            <div className="text-center py-20 bg-white rounded-xl border border-gray-200">
              <div className="w-20 h-20 mx-auto mb-6 bg-red-100 rounded-2xl flex items-center justify-center">
                <User className="w-10 h-10 text-red-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                Failed to load avatars
              </h3>
              <p className="text-gray-500 mb-4">
                Please try refreshing the page or check back later.
              </p>
              <Button variant="outline" onClick={() => window.location.reload()}>
                Retry
              </Button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 mb-8">
                {shuffledAvatars?.map((avatar) => {
                  const isSelected = selectedAvatar === avatar.id;
                  const firstName = avatar?.name?.split(' ').length > 1 
                    ? avatar?.name?.split(' ')[0] 
                    : avatar?.name;

                  return (
                    <Card
                      key={avatar.id}
                      className={`group cursor-pointer transition-all duration-200 overflow-hidden ${
                        isSelected
                          ? "ring-2 ring-primary border-primary shadow-md"
                          : "border-gray-200 hover:border-primary/30 hover:shadow-sm"
                      }`}
                      onClick={() => selectAvatar(avatar.id)}
                      role="button"
                      tabIndex={0}
                      data-testid={`card-avatar-${avatar.id}`}
                    >
                      <CardContent className="p-0">
                        {/* Avatar Image */}
                        <div className="aspect-square relative bg-gradient-to-br from-gray-100 to-gray-50 overflow-hidden">
                          <img
                            src={avatar.imageUrl}
                            alt={avatar.name}
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                          
                          {/* Selection Indicator */}
                          {isSelected && (
                            <div className="absolute top-2 right-2 w-5 h-5 bg-primary rounded-full flex items-center justify-center shadow-md">
                              <Check className="w-3 h-3 text-white" />
                            </div>
                          )}

                          {/* Availability Badge */}
                          <div className="absolute top-2 left-2">
                            <Badge className="bg-green-100 text-green-700 border-green-200 text-[10px] px-1.5 py-0.5 font-medium">
                              Available
                            </Badge>
                          </div>
                        </div>

                        {/* Avatar Info */}
                        <div className="p-2 bg-white">
                          <div className="flex items-center justify-between">
                            <h3 className="text-sm font-semibold text-gray-900 truncate">
                              {firstName}
                            </h3>
                            {isSelected && (
                              <Check className="w-3 h-3 text-primary flex-shrink-0" />
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 mb-8">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage(page - 1)}
                    disabled={page === 1}
                    className="w-9 h-9 p-0"
                    data-testid="button-prev-page"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </Button>
                  
                  <div className="flex items-center gap-1">
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                      <Button
                        key={pageNum}
                        variant={page === pageNum ? "default" : "outline"}
                        size="sm"
                        onClick={() => setPage(pageNum)}
                        className="w-9 h-9 p-0"
                        data-testid={`button-page-${pageNum}`}
                      >
                        {pageNum}
                      </Button>
                    ))}
                  </div>
                  
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage(page + 1)}
                    disabled={page === totalPages}
                    className="w-9 h-9 p-0"
                    data-testid="button-next-page"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              )}
            </>
          )}

          {/* Continue Button - Fixed at bottom */}
          <div className="sticky bottom-0 bg-gradient-to-t from-gray-50 via-gray-50 to-transparent pt-8 pb-4">
            <div className="flex justify-center">
              <Button
                size="lg"
                onClick={continueToPreSession}
                disabled={!selectedAvatar}
                className={`px-8 py-3 text-base font-semibold min-w-[220px] transition-all ${
                  selectedAvatar
                    ? "bg-primary hover:bg-primary/90 text-white shadow-lg hover:shadow-xl"
                    : "bg-gray-200 text-gray-500 cursor-not-allowed"
                }`}
                data-testid="button-continue-setup"
              >
                Continue to Setup
                <ChevronRight className="w-5 h-5 ml-2" />
              </Button>
            </div>
            {!selectedAvatar && (
              <p className="text-center text-sm text-gray-400 mt-3">
                Select an avatar to continue
              </p>
            )}
          </div>
        </div>
      </div>
    </ModernDashboardLayout>
  );
}
