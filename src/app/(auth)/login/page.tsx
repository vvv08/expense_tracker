import type { Metadata } from "next";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LogInForm } from "@/features/auth/login-form";

export const metadata: Metadata = { title: "Log in" };

export default function LogInPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Log in</CardTitle>
      </CardHeader>
      <CardContent>
        <LogInForm />
      </CardContent>
    </Card>
  );
}
