import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { EmployeeCohort } from "@shared/schema";
import { Loader2, Plus } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DataTable } from "@/components/ui/data-table";
import { useLocation } from "wouter";

export default function EmployeeCohortsPage() {
  const [, setLocation] = useLocation();

  const { data: cohorts, isLoading: cohortsLoading } = useQuery<EmployeeCohort[]>({
    queryKey: ["/api/employee-cohorts"],
  });

  const columns = [
    {
      accessorKey: "name",
      header: "Cohort Name",
    },
    {
      accessorKey: "description",
      header: "Description",
    },
    {
      accessorKey: "locationPreference",
      header: "Location",
      cell: ({ row }: { row: any }) => (
        <Badge variant="secondary" className="capitalize">
          {row.original.locationPreference}
        </Badge>
      ),
    },
    {
      accessorKey: "employeeIds",
      header: "Employees",
      cell: ({ row }: { row: any }) => (
        <Badge variant="outline">
          {Array.isArray(row.original.employeeIds) ? row.original.employeeIds.length : 0} Members
        </Badge>
      ),
    },
    {
      id: "actions",
      cell: ({ row }: { row: any }) => (
        <Button
          variant="outline"
          size="sm"
          onClick={(e) => {
            e.stopPropagation(); // Prevent row click when clicking the button
            setLocation(`/employee-cohorts/${row.original.id}`);
          }}
        >
          View Details
        </Button>
      ),
    },
  ];

  const handleRowClick = (row: any) => {
    setLocation(`/employee-cohorts/${row.original.id}`);
  };

  if (cohortsLoading) {
    return (
      <DashboardLayout>
        <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6 space-y-6">
        <Card>
          <CardHeader>
            <div className="flex justify-between items-center">
              <div>
                <CardTitle>Employee Learning Cohorts</CardTitle>
                <CardDescription>
                  View and manage employee learning cohorts
                </CardDescription>
              </div>
              <Button onClick={() => setLocation('/employee-cohorts/create')}>
                <Plus className="w-4 h-4 mr-2" />
                Create Cohort
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <DataTable
              columns={columns}
              data={cohorts || []}
              pagination
              onRowClick={handleRowClick}
            />
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}