

import React, { useState } from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Progress } from "@/components/ui/progress";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import DashboardLayout from '@/components/layout/dashboard-layout';
const avatarData = [
  {
    id: 'Dexter_Lawyer_Sitting_public',
    name: 'Dexter',
    ethnicity: 'American',
    gender: 'Male',
    role: 'Manager',
    image: 'https://files2.heygen.ai/avatar/v3/e20ac0c902184ff793e75ae4e139b7dc_45600/preview_target.webp'
  },
  {
    id: 'Elenora_IT_Sitting_public',
    name: 'Elenora',
    ethnicity: 'German',
    gender: 'Female',
    role: 'Manager',
    image: 'https://files2.heygen.ai/avatar/v3/cbd4a69890a040e6a0d54088e606a559_45610/preview_talk_3.webp'
  },
  {
    id: 'June_HR_public',
    name: 'June',
    ethnicity: 'Asian',
    gender: 'Female',
    role: 'Manager',
    image: 'https://files2.heygen.ai/avatar/v3/74447a27859a456c955e01f21ef18216_45620/preview_talk_1.webp'
  }
];

export default function AvatarSelectPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const scenarioId = searchParams.get('scenarioId');
  const [selectedAvatar, setSelectedAvatar] = useState(null);

  const selectAvatar = (avatarId: string) => {
    setSelectedAvatar(avatarId);
  };

  const continueToPreSession = () => {
    if (selectedAvatar) {
      navigate(`/avatar/practice/pre-session?scenarioId=${scenarioId}&avatarId=${selectedAvatar}`);
    }
  };

  return (
    <DashboardLayout>
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center gap-4 mb-6">
          <Link to="/avatar/practice" className="text-gray-500 hover:text-gray-700">
            ← Back
          </Link>
          <h1 className="text-2xl font-bold">Select an Avatar</h1>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {avatarData.map((avatar) => (
            <Card 
              key={avatar.id} 
              draggable={true}
              
              className={`p-4 cursor-pointer transition-shadow ${
                selectedAvatar === avatar.id ? 'border-2 border-primary bg-primary/10' : ''
              }`}
              onClick={() => {
                console.log('Avatar selected:', avatar.id);
                selectAvatar(avatar.id);
              }}
              role="button"
              tabIndex={0}
            >
              <div className="aspect-square relative mb-4">
                <img
                  src={avatar.image}
                  alt={avatar.name}
                  
                  className="object-cover rounded-lg"
                />
              </div>
              <h3 className="text-lg font-medium">{avatar.name}</h3>
              <p className="text-sm text-gray-600 mb-2">Role: {avatar.role}</p>
              <p className="text-sm text-gray-600 mb-4">
                {avatar.gender} • {avatar.ethnicity}
              </p>
            </Card>
          ))}
        </div>

        <div className="mt-8 flex justify-end">
          <Button 
            color="primary"
            size="lg"
            onClick={continueToPreSession}
            disabled={!selectedAvatar}
            className={!selectedAvatar ? 'opacity-50' : ''}
          >
            Continue
          </Button>
        </div>
      </div>
    </div>
    </DashboardLayout>
  );
}
