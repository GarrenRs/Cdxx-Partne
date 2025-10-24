
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Users, Search, Plus, Star, Briefcase, Loader2, Edit, Trash2, Building, Phone, Calendar, TrendingUp } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { AdminSidebar } from '@/components/AdminSidebar';
import { apiRequest } from '@/lib/queryClient';
import type { Partner, User } from '@shared/schema';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { format } from 'date-fns';

type PartnerWithUser = Partner & { user: User };

const partnerFormSchema = z.object({
  email: z.string().email('البريد الإلكتروني غير صحيح'),
  firstName: z.string().min(2, 'الاسم الأول يجب أن يكون حرفين على الأقل'),
  lastName: z.string().min(2, 'اسم العائلة يجب أن يكون حرفين على الأقل'),
  companyName: z.string().optional(),
  phoneNumber: z.string().min(10, 'رقم الهاتف يجب أن يكون 10 أرقام على الأقل'),
  experienceYears: z.coerce.number().min(0, 'سنوات الخبرة لا يمكن أن تكون سالبة'),
  level: z.enum(['level_1', 'level_2', 'level_3']),
});

type PartnerFormData = z.infer<typeof partnerFormSchema>;

export default function PartnersManagement() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [filterLevel, setFilterLevel] = useState<string>('all');
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [editingPartner, setEditingPartner] = useState<PartnerWithUser | null>(null);
  const [deletingPartnerId, setDeletingPartnerId] = useState<string | null>(null);

  const { data: partners, isLoading } = useQuery<PartnerWithUser[]>({
    queryKey: ['/api/admin/partners'],
  });

  const addForm = useForm<PartnerFormData>({
    resolver: zodResolver(partnerFormSchema),
    defaultValues: {
      email: '',
      firstName: '',
      lastName: '',
      companyName: '',
      phoneNumber: '',
      experienceYears: 0,
      level: 'level_1',
    },
  });

  const editForm = useForm<PartnerFormData>({
    resolver: zodResolver(partnerFormSchema),
  });

  const createPartnerMutation = useMutation({
    mutationFn: async (data: PartnerFormData) => {
      // First create or get user
      const userResponse = await apiRequest('POST', '/api/admin/users', {
        email: data.email,
        firstName: data.firstName,
        lastName: data.lastName,
      });
      
      const user = await userResponse.json();

      // Then create partner
      const partnerResponse = await apiRequest('POST', '/api/admin/partners', {
        userId: user.id,
        companyName: data.companyName || null,
        phoneNumber: data.phoneNumber,
        experienceYears: Number(data.experienceYears),
        level: data.level,
      });
      
      return await partnerResponse.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/partners'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/stats'] });
      setIsAddDialogOpen(false);
      addForm.reset();
      toast({
        title: 'تم إضافة الشريك بنجاح',
        description: 'تم حفظ بيانات الشريك الجديد في النظام',
      });
    },
    onError: (error: any) => {
      console.error('Create partner mutation error:', error);
      
      // Check if it's an auth error
      if (error.message?.includes('401') || error.message?.includes('Unauthorized')) {
        toast({
          title: 'انتهت الجلسة',
          description: 'يرجى تسجيل الدخول مرة أخرى',
          variant: 'destructive',
        });
        // Redirect to login after a short delay
        setTimeout(() => {
          window.location.href = '/admin/login';
        }, 1500);
      } else {
        toast({
          title: 'خطأ في الإضافة',
          description: error.message || 'فشل في إضافة الشريك، يرجى المحاولة مرة أخرى',
          variant: 'destructive',
        });
      }
    },
  });

  const updatePartnerMutation = useMutation({
    mutationFn: async ({ id, userId, data }: { id: string; userId: string; data: PartnerFormData }) => {
      // Update user info
      await apiRequest('PATCH', `/api/admin/users/${userId}`, {
        email: data.email,
        firstName: data.firstName,
        lastName: data.lastName,
      });

      // Update partner info
      const response = await apiRequest('PATCH', `/api/admin/partners/${id}`, {
        companyName: data.companyName,
        phoneNumber: data.phoneNumber,
        experienceYears: data.experienceYears,
        level: data.level,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/partners'] });
      setEditingPartner(null);
      editForm.reset();
      toast({
        title: 'تم التحديث بنجاح',
        description: 'تم تحديث بيانات الشريك',
      });
    },
    onError: () => {
      toast({
        title: 'خطأ في التحديث',
        description: 'فشل في تحديث بيانات الشريك',
        variant: 'destructive',
      });
    },
  });

  const deletePartnerMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest('DELETE', `/api/admin/partners/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/partners'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/stats'] });
      setDeletingPartnerId(null);
      toast({
        title: 'تم الحذف بنجاح',
        description: 'تم حذف الشريك من النظام',
      });
    },
    onError: () => {
      toast({
        title: 'خطأ في الحذف',
        description: 'فشل في حذف الشريك',
        variant: 'destructive',
      });
    },
  });

  const handleAddPartner = (data: PartnerFormData) => {
    createPartnerMutation.mutate(data);
  };

  const handleEditPartner = (data: PartnerFormData) => {
    if (editingPartner) {
      updatePartnerMutation.mutate({ 
        id: editingPartner.id, 
        userId: editingPartner.userId,
        data 
      });
    }
  };

  const handleDeletePartner = () => {
    if (deletingPartnerId) {
      deletePartnerMutation.mutate(deletingPartnerId);
    }
  };

  const openEditDialog = (partner: PartnerWithUser) => {
    setEditingPartner(partner);
    editForm.reset({
      email: partner.user.email || '',
      firstName: partner.user.firstName || '',
      lastName: partner.user.lastName || '',
      companyName: partner.companyName || '',
      phoneNumber: partner.phoneNumber || '',
      experienceYears: partner.experienceYears || 0,
      level: partner.level,
    });
  };

  const filteredPartners = partners?.filter(p => {
    const fullName = `${p.user.firstName} ${p.user.lastName} ${p.companyName || ''}`.toLowerCase();
    const matchesSearch = fullName.includes(searchQuery.toLowerCase());
    const matchesLevel = filterLevel === 'all' || p.level === filterLevel;
    return matchesSearch && matchesLevel;
  });

  const getLevelBadgeColor = (level: string) => {
    switch (level) {
      case 'level_3':
        return 'bg-yellow-500/20 text-yellow-500 border-yellow-500/30';
      case 'level_2':
        return 'bg-blue-500/20 text-blue-500 border-blue-500/30';
      case 'level_1':
        return 'bg-green-500/20 text-green-500 border-green-500/30';
      default:
        return 'bg-muted/20 text-muted-foreground border-muted/30';
    }
  };

  const getLevelLabel = (level: string) => {
    return level.replace('level_', 'المستوى ');
  };

  const PartnerFormFields = ({ form }: { form: any }) => (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="firstName">الاسم الأول *</Label>
          <Input
            id="firstName"
            {...form.register('firstName')}
            placeholder="محمد"
          />
          {form.formState.errors.firstName && (
            <p className="text-sm text-destructive">{form.formState.errors.firstName.message}</p>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="lastName">اسم العائلة *</Label>
          <Input
            id="lastName"
            {...form.register('lastName')}
            placeholder="أحمد"
          />
          {form.formState.errors.lastName && (
            <p className="text-sm text-destructive">{form.formState.errors.lastName.message}</p>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="email" className="flex items-center gap-2">
          البريد الإلكتروني *
        </Label>
        <Input
          id="email"
          type="email"
          {...form.register('email')}
          placeholder="partner@example.com"
          dir="ltr"
        />
        {form.formState.errors.email && (
          <p className="text-sm text-destructive">{form.formState.errors.email.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="companyName" className="flex items-center gap-2">
          <Building className="h-4 w-4" />
          اسم الشركة (اختياري)
        </Label>
        <Input
          id="companyName"
          {...form.register('companyName')}
          placeholder="شركة التقنية المتقدمة"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="phoneNumber" className="flex items-center gap-2">
            <Phone className="h-4 w-4" />
            رقم الهاتف *
          </Label>
          <Input
            id="phoneNumber"
            {...form.register('phoneNumber')}
            placeholder="+966 50 123 4567"
            dir="ltr"
          />
          {form.formState.errors.phoneNumber && (
            <p className="text-sm text-destructive">{form.formState.errors.phoneNumber.message}</p>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="experienceYears" className="flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            سنوات الخبرة *
          </Label>
          <Input
            id="experienceYears"
            type="number"
            min="0"
            {...form.register('experienceYears')}
            placeholder="5"
          />
          {form.formState.errors.experienceYears && (
            <p className="text-sm text-destructive">{form.formState.errors.experienceYears.message}</p>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="level" className="flex items-center gap-2">
          <Star className="h-4 w-4" />
          مستوى الشريك *
        </Label>
        <Select 
          value={form.watch('level')} 
          onValueChange={(value) => form.setValue('level', value)}
        >
          <SelectTrigger>
            <SelectValue placeholder="اختر المستوى" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="level_1">المستوى 1</SelectItem>
            <SelectItem value="level_2">المستوى 2</SelectItem>
            <SelectItem value="level_3">المستوى 3</SelectItem>
          </SelectContent>
        </Select>
        {form.formState.errors.level && (
          <p className="text-sm text-destructive">{form.formState.errors.level.message}</p>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5" dir="rtl">
      <AdminSidebar />
      
      <div className="md:mr-72">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8"
          >
            <h1 className="text-4xl font-bold text-foreground mb-2">إدارة الشركاء</h1>
            <p className="text-muted-foreground">إدارة ومتابعة جميع الشركاء النشطين</p>
          </motion.div>

          <Card className="p-6 backdrop-blur-xl bg-card/80 border-2 border-primary/10 shadow-xl">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-6">
              <div className="flex items-center gap-3 flex-1 w-full md:max-w-md">
                <div className="relative flex-1">
                  <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="البحث عن شريك..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pr-10"
                  />
                </div>
                <Select value={filterLevel} onValueChange={setFilterLevel}>
                  <SelectTrigger className="w-[150px]">
                    <SelectValue placeholder="المستوى" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">كل المستويات</SelectItem>
                    <SelectItem value="level_3">المستوى 3</SelectItem>
                    <SelectItem value="level_2">المستوى 2</SelectItem>
                    <SelectItem value="level_1">المستوى 1</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant="secondary" className="text-sm px-3 py-1">
                  {filteredPartners?.length || 0} شريك نشط
                </Badge>
                <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
                  <DialogTrigger asChild>
                    <Button className="bg-gradient-to-r from-primary to-primary/80">
                      <Plus className="ml-2 h-4 w-4" />
                      إضافة شريك جديد
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-2xl" dir="rtl">
                    <DialogHeader>
                      <DialogTitle className="text-2xl">إضافة شريك جديد</DialogTitle>
                      <DialogDescription>
                        أضف شريكاً جديداً إلى شبكة CODEXX
                      </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={addForm.handleSubmit(handleAddPartner)} className="space-y-6">
                      <PartnerFormFields form={addForm} />
                      <DialogFooter>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setIsAddDialogOpen(false)}
                        >
                          إلغاء
                        </Button>
                        <Button
                          type="submit"
                          disabled={createPartnerMutation.isPending}
                          className="bg-gradient-to-r from-primary to-primary/80"
                        >
                          {createPartnerMutation.isPending && (
                            <Loader2 className="ml-2 h-4 w-4 animate-spin" />
                          )}
                          إضافة الشريك
                        </Button>
                      </DialogFooter>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>
            </div>

            {isLoading ? (
              <div className="flex justify-center items-center py-16">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : filteredPartners && filteredPartners.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredPartners.map((partner) => {
                  const fullName = [partner.user.firstName, partner.user.lastName].filter(Boolean).join(' ') || 'شريك';
                  const initials = fullName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

                  return (
                    <motion.div
                      key={partner.id}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      whileHover={{ scale: 1.02 }}
                      transition={{ duration: 0.2 }}
                    >
                      <Card className="p-6 h-full backdrop-blur-xl bg-card/50 border-card-border hover:shadow-lg transition-all duration-300">
                        <div className="flex items-start justify-between mb-4">
                          <Avatar className="w-16 h-16 border-2 border-primary">
                            <AvatarFallback className="text-xl font-semibold bg-primary/10 text-primary">
                              {initials}
                            </AvatarFallback>
                          </Avatar>
                          <Badge className={getLevelBadgeColor(partner.level)}>
                            {getLevelLabel(partner.level)}
                          </Badge>
                        </div>

                        <div className="space-y-2 mb-4">
                          <h3 className="text-lg font-semibold text-foreground">{fullName}</h3>
                          {partner.companyName && (
                            <p className="text-sm text-muted-foreground flex items-center gap-1">
                              <Building className="h-3.5 w-3.5" />
                              {partner.companyName}
                            </p>
                          )}
                          <p className="text-sm text-muted-foreground flex items-center gap-1">
                            <Phone className="h-3.5 w-3.5" />
                            {partner.phoneNumber}
                          </p>
                        </div>

                        <div className="space-y-2 pt-4 border-t border-border">
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground flex items-center gap-1">
                              <Briefcase className="h-3.5 w-3.5" />
                              المشاريع النشطة
                            </span>
                            <span className="font-semibold text-foreground">{partner.activeProjects}</span>
                          </div>
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground flex items-center gap-1">
                              <TrendingUp className="h-3.5 w-3.5" />
                              إجمالي الأرباح
                            </span>
                            <span className="font-semibold text-foreground">${partner.totalProfit}</span>
                          </div>
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground flex items-center gap-1">
                              <Calendar className="h-3.5 w-3.5" />
                              انضم في
                            </span>
                            <span className="font-semibold text-foreground">
                              {partner.joinedAt ? format(new Date(partner.joinedAt), 'MM/yyyy') : 'N/A'}
                            </span>
                          </div>
                        </div>

                        <div className="flex gap-2 mt-4 pt-4 border-t border-border">
                          <Button
                            variant="outline"
                            size="sm"
                            className="flex-1"
                            onClick={() => openEditDialog(partner)}
                          >
                            <Edit className="h-3 w-3 ml-1" />
                            تعديل
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setDeletingPartnerId(partner.id)}
                          >
                            <Trash2 className="h-3 w-3 text-destructive" />
                          </Button>
                        </div>
                      </Card>
                    </motion.div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-16">
                <Users className="h-16 w-16 text-muted-foreground/30 mx-auto mb-4" />
                <p className="text-muted-foreground mb-2">
                  {searchQuery || filterLevel !== 'all' ? 'لا توجد نتائج للبحث' : 'لا يوجد شركاء حالياً'}
                </p>
                <p className="text-sm text-muted-foreground">
                  قم بإضافة شركاء جدد أو قبول طلبات الشراكة
                </p>
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* Edit Dialog */}
      <Dialog open={!!editingPartner} onOpenChange={(open) => !open && setEditingPartner(null)}>
        <DialogContent className="max-w-2xl" dir="rtl">
          <DialogHeader>
            <DialogTitle className="text-2xl">تعديل بيانات الشريك</DialogTitle>
            <DialogDescription>
              قم بتحديث معلومات الشريك في النظام
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={editForm.handleSubmit(handleEditPartner)} className="space-y-6">
            <PartnerFormFields form={editForm} />
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingPartner(null)}
              >
                إلغاء
              </Button>
              <Button
                type="submit"
                disabled={updatePartnerMutation.isPending}
              >
                {updatePartnerMutation.isPending && (
                  <Loader2 className="ml-2 h-4 w-4 animate-spin" />
                )}
                حفظ التغييرات
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deletingPartnerId} onOpenChange={(open) => !open && setDeletingPartnerId(null)}>
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle>هل أنت متأكد من الحذف؟</AlertDialogTitle>
            <AlertDialogDescription>
              هذا الإجراء لا يمكن التراجع عنه. سيتم حذف الشريك وجميع بياناته المرتبطة نهائياً.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeletePartner}
              disabled={deletePartnerMutation.isPending}
              className="bg-destructive hover:bg-destructive/90"
            >
              {deletePartnerMutation.isPending && <Loader2 className="ml-2 h-4 w-4 animate-spin" />}
              حذف الشريك
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
