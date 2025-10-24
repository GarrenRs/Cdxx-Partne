import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Loader2,
  Shield,
  Key,
  Send,
  Copy,
  Check,
  ExternalLink,
  UserCog,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { AdminSidebar } from "@/components/AdminSidebar";
import { apiRequest } from "@/lib/queryClient";
import type { Partner, User } from "@shared/schema";
import { useState } from "react";
import { useForm } from "react-hook-form";

type PartnerWithUser = Partner & { user: User };

type PartnerCredential = {
  id: string;
  username: string;
  partnerId: string;
  isActive: boolean;
  lastLogin: Date | null;
  createdAt: Date;
};

type GenerateAccessForm = {
  username: string;
  password: string;
};

export default function PartnerDashboardManagement() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedPartner, setSelectedPartner] =
    useState<PartnerWithUser | null>(null);
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const [generatedCredentials, setGeneratedCredentials] = useState<{
    username: string;
    password: string;
    url: string;
  } | null>(null);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [existingCredential, setExistingCredential] =
    useState<PartnerCredential | null>(null);

  const credentialsForm = useForm<GenerateAccessForm>({
    defaultValues: {
      username: "",
      password: "",
    },
  });

  const { data: partners, isLoading } = useQuery<PartnerWithUser[]>({
    queryKey: ["/api/admin/partners"],
  });

  const checkCredentialsMutation = useMutation({
    mutationFn: async (partnerId: string) => {
      try {
        const response = await apiRequest(
          "GET",
          `/api/admin/partners/${partnerId}/credentials`,
        );
        return response as PartnerCredential;
      } catch (error: any) {
        if (error.message.includes("404")) {
          return null;
        }
        throw error;
      }
    },
    onSuccess: (data, partnerId) => {
      if (data) {
        setExistingCredential(data);
      } else {
        setExistingCredential(null);
        setShowCreateDialog(true);
      }
    },
  });

  const createCredentialsMutation = useMutation({
    mutationFn: async ({
      partnerId,
      data,
    }: {
      partnerId: string;
      data: GenerateAccessForm;
    }) => {
      const response = await apiRequest(
        "POST",
        `/api/admin/partners/${partnerId}/credentials`,
        data,
      );
      return { ...response, password: data.password };
    },
    onSuccess: (data) => {
      setGeneratedCredentials({
        username: data.credential.username,
        password: data.password,
        url: `${window.location.origin}/partner-login`,
      });
      setShowCreateDialog(false);
      credentialsForm.reset();
      queryClient.invalidateQueries({ queryKey: ["/api/admin/partners"] });
      toast({
        title: "تم إنشاء بيانات الدخول بنجاح",
        description: "تم إنشاء اسم المستخدم وكلمة المرور",
      });
    },
    onError: (error: any) => {
      toast({
        title: "خطأ في الإنشاء",
        description: error.message || "فشل في إنشاء بيانات الدخول",
        variant: "destructive",
      });
    },
  });

  const copyToClipboard = (text: string, type: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedText(type);
      toast({
        title: "تم النسخ",
        description: "تم نسخ النص إلى الحافظة",
      });
      setTimeout(() => setCopiedText(null), 2000);
    });
  };

  const handleGenerateAccess = (partner: PartnerWithUser) => {
    setSelectedPartner(partner);
    setExistingCredential(null);
    setGeneratedCredentials(null);
    checkCredentialsMutation.mutate(partner.id);
  };

  const handleCreateCredentials = (data: GenerateAccessForm) => {
    if (selectedPartner) {
      createCredentialsMutation.mutate({ partnerId: selectedPartner.id, data });
    }
  };

  return (
    <div
      className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5"
      dir="rtl"
    >
      <AdminSidebar />

      <div className="md:mr-72">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8"
          >
            <div className="flex items-center gap-3 mb-2">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                <Shield className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-4xl font-bold text-foreground">
                  إدارة لوحات الشركاء
                </h1>
                <p className="text-muted-foreground">
                  تسليم وإدارة الوصول للوحات التحكم الخاصة بالشركاء
                </p>
              </div>
            </div>
          </motion.div>

          <div className="grid grid-cols-1 gap-6">
            {isLoading ? (
              <div className="flex justify-center items-center py-16">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : partners && partners.length > 0 ? (
              partners.map((partner) => {
                const fullName =
                  [partner.user.firstName, partner.user.lastName]
                    .filter(Boolean)
                    .join(" ") || "شريك";
                const initials = fullName
                  .split(" ")
                  .map((n) => n[0])
                  .join("")
                  .toUpperCase()
                  .slice(0, 2);

                return (
                  <motion.div
                    key={partner.id}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                  >
                    <Card className="p-6 backdrop-blur-xl bg-card/80 border-2 border-primary/10 hover:shadow-xl transition-all duration-300">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <Avatar className="w-16 h-16 border-2 border-primary">
                            <AvatarFallback className="text-xl font-semibold bg-primary/10 text-primary">
                              {initials}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <h3 className="text-xl font-bold text-foreground mb-1">
                              {fullName}
                            </h3>
                            <p className="text-sm text-muted-foreground mb-1">
                              {partner.user.email}
                            </p>
                            {partner.companyName && (
                              <p className="text-sm text-muted-foreground">
                                {partner.companyName}
                              </p>
                            )}
                            <div className="flex items-center gap-2 mt-2">
                              <Badge className="bg-green-500/10 text-green-500 border-green-500/20">
                                {partner.level.replace("level_", "المستوى ")}
                              </Badge>
                              <Badge variant="secondary">
                                {partner.activeProjects} مشروع نشط
                              </Badge>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <Button
                            onClick={() =>
                              window.open("/partner-dashboard", "_blank")
                            }
                            variant="outline"
                            className="gap-2"
                          >
                            <ExternalLink className="h-4 w-4" />
                            معاينة اللوحة
                          </Button>
                          <Button
                            onClick={() => handleGenerateAccess(partner)}
                            className="bg-gradient-to-r from-purple-500 to-pink-500 gap-2"
                            disabled={checkCredentialsMutation.isPending}
                          >
                            {checkCredentialsMutation.isPending ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Key className="h-4 w-4" />
                            )}
                            إدارة الوصول
                          </Button>
                        </div>
                      </div>
                    </Card>
                  </motion.div>
                );
              })
            ) : (
              <Card className="p-16 text-center backdrop-blur-xl bg-card/50 border-2 border-primary/10">
                <UserCog className="h-16 w-16 text-muted-foreground/30 mx-auto mb-4" />
                <p className="text-muted-foreground mb-2">
                  لا يوجد شركاء حالياً
                </p>
                <p className="text-sm text-muted-foreground">
                  قم بإضافة شركاء جدد من قسم إدارة الشركاء
                </p>
              </Card>
            )}
          </div>
        </div>
      </div>

      {/* Create Credentials Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="max-w-md" dir="rtl">
          <DialogHeader>
            <DialogTitle className="text-2xl flex items-center gap-2">
              <Key className="h-6 w-6 text-primary" />
              إنشاء بيانات دخول جديدة
            </DialogTitle>
            <DialogDescription>
              قم بإنشاء اسم مستخدم وكلمة مرور للشريك
            </DialogDescription>
          </DialogHeader>

          <Form {...credentialsForm}>
            <form
              onSubmit={credentialsForm.handleSubmit(handleCreateCredentials)}
              className="space-y-4"
            >
              <FormField
                control={credentialsForm.control}
                name="username"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>اسم المستخدم</FormLabel>
                    <FormControl>
                      <Input {...field} dir="ltr" placeholder="username" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={credentialsForm.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>كلمة المرور</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        type="password"
                        dir="ltr"
                        placeholder="••••••••"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowCreateDialog(false)}
                >
                  إلغاء
                </Button>
                <Button
                  type="submit"
                  disabled={createCredentialsMutation.isPending}
                >
                  {createCredentialsMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin ml-2" />
                      جاري الإنشاء...
                    </>
                  ) : (
                    "إنشاء"
                  )}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Existing Credentials Dialog */}
      <Dialog
        open={!!existingCredential}
        onOpenChange={(open) => !open && setExistingCredential(null)}
      >
        <DialogContent className="max-w-md" dir="rtl">
          <DialogHeader>
            <DialogTitle className="text-2xl flex items-center gap-2">
              <Shield className="h-6 w-6 text-amber-500" />
              بيانات الدخول الموجودة
            </DialogTitle>
            <DialogDescription>
              هذا الشريك لديه بيانات دخول بالفعل
            </DialogDescription>
          </DialogHeader>

          {existingCredential && (
            <div className="space-y-4">
              <div className="p-4 bg-muted rounded-lg space-y-2">
                <div className="text-sm">
                  <span className="font-semibold">اسم المستخدم:</span>{" "}
                  {existingCredential.username}
                </div>
                <div className="text-sm">
                  <span className="font-semibold">الحالة:</span>{" "}
                  <Badge
                    className={
                      existingCredential.isActive
                        ? "bg-green-500"
                        : "bg-red-500"
                    }
                  >
                    {existingCredential.isActive ? "نشط" : "غير نشط"}
                  </Badge>
                </div>
                {existingCredential.lastLogin && (
                  <div className="text-sm text-muted-foreground">
                    آخر دخول:{" "}
                    {new Date(existingCredential.lastLogin).toLocaleString(
                      "ar-SA",
                    )}
                  </div>
                )}
              </div>

              <div className="p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                <p className="text-sm text-blue-600 dark:text-blue-400">
                  لإنشاء بيانات دخول جديدة، يرجى حذف البيانات الحالية أولاً أو
                  تحديثها من خلال قسم إدارة الشركاء.
                </p>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button onClick={() => setExistingCredential(null)}>إغلاق</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Generated Credentials Dialog */}
      <Dialog
        open={!!generatedCredentials}
        onOpenChange={(open) => !open && setGeneratedCredentials(null)}
      >
        <DialogContent className="max-w-2xl" dir="rtl">
          <DialogHeader>
            <DialogTitle className="text-2xl flex items-center gap-2">
              <Shield className="h-6 w-6 text-primary" />
              تفاصيل الوصول للوحة الشريك
            </DialogTitle>
            <DialogDescription>
              قم بنسخ المعلومات التالية وإرسالها للشريك
            </DialogDescription>
          </DialogHeader>

          {generatedCredentials && selectedPartner && (
            <div className="space-y-6">
              {/* Partner Info */}
              <div className="p-4 bg-muted/50 rounded-lg">
                <h3 className="font-semibold text-foreground mb-2">
                  معلومات الشريك
                </h3>
                <div className="space-y-1 text-sm">
                  <p className="text-muted-foreground">
                    <span className="font-medium text-foreground">الاسم:</span>{" "}
                    {[
                      selectedPartner.user.firstName,
                      selectedPartner.user.lastName,
                    ]
                      .filter(Boolean)
                      .join(" ")}
                  </p>
                  <p className="text-muted-foreground">
                    <span className="font-medium text-foreground">
                      البريد الإلكتروني:
                    </span>{" "}
                    {selectedPartner.user.email}
                  </p>
                  {selectedPartner.companyName && (
                    <p className="text-muted-foreground">
                      <span className="font-medium text-foreground">
                        الشركة:
                      </span>{" "}
                      {selectedPartner.companyName}
                    </p>
                  )}
                </div>
              </div>

              {/* Login Credentials */}
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-base font-semibold">
                    اسم المستخدم
                  </Label>
                  <div className="flex gap-2">
                    <Input
                      value={generatedCredentials.username}
                      readOnly
                      className="flex-1 font-mono text-sm"
                      dir="ltr"
                    />
                    <Button
                      onClick={() =>
                        copyToClipboard(
                          generatedCredentials.username,
                          "username",
                        )
                      }
                      variant="outline"
                      size="icon"
                    >
                      {copiedText === "username" ? (
                        <Check className="h-4 w-4 text-green-500" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-base font-semibold">كلمة المرور</Label>
                  <div className="flex gap-2">
                    <Input
                      value={generatedCredentials.password}
                      readOnly
                      className="flex-1 font-mono text-sm"
                      dir="ltr"
                      type="text"
                    />
                    <Button
                      onClick={() =>
                        copyToClipboard(
                          generatedCredentials.password,
                          "password",
                        )
                      }
                      variant="outline"
                      size="icon"
                    >
                      {copiedText === "password" ? (
                        <Check className="h-4 w-4 text-green-500" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                  <p className="text-xs text-amber-600 dark:text-amber-400">
                    ⚠️ هذه هي المرة الوحيدة التي ستظهر فيها كلمة المرور. احفظها
                    في مكان آمن.
                  </p>
                </div>

                <div className="space-y-2">
                  <Label className="text-base font-semibold">
                    رابط تسجيل الدخول
                  </Label>
                  <div className="flex gap-2">
                    <Input
                      value={generatedCredentials.url}
                      readOnly
                      className="flex-1 font-mono text-sm"
                      dir="ltr"
                    />
                    <Button
                      onClick={() =>
                        copyToClipboard(generatedCredentials.url, "url")
                      }
                      variant="outline"
                      size="icon"
                    >
                      {copiedText === "url" ? (
                        <Check className="h-4 w-4 text-green-500" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="flex items-center gap-3 p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center">
                  <Send className="h-5 w-5 text-blue-500" />
                </div>
                <div className="flex-1">
                  <h4 className="font-semibold text-foreground mb-1">
                    إرسال التعليمات
                  </h4>
                  <p className="text-xs text-muted-foreground">
                    انسخ التعليمات وأرسلها للشريك عبر البريد الإلكتروني أو
                    واتساب
                  </p>
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              onClick={() => setGeneratedCredentials(null)}
              variant="outline"
            >
              إغلاق
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
