
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Plus, Edit, Trash2, Search, UserPlus, Loader2, Image, Globe, Code, FileText } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { AdminSidebar } from '@/components/AdminSidebar';
import type { Project, Partner } from '@shared/schema';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';

const projectFormSchema = z.object({
  nameEn: z.string().min(3, 'اسم المشروع بالإنجليزية يجب أن يكون 3 أحرف على الأقل'),
  nameAr: z.string().min(3, 'اسم المشروع بالعربية يجب أن يكون 3 أحرف على الأقل'),
  descriptionEn: z.string().min(20, 'الوصف بالإنجليزية يجب أن يكون 20 حرف على الأقل'),
  descriptionAr: z.string().min(20, 'الوصف بالعربية يجب أن يكون 20 حرف على الأقل'),
  techStack: z.string().min(1, 'التقنيات المستخدمة مطلوبة'),
  requirementsEn: z.string().min(20, 'المتطلبات بالإنجليزية يجب أن تكون 20 حرف على الأقل'),
  requirementsAr: z.string().min(20, 'المتطلبات بالعربية يجب أن تكون 20 حرف على الأقل'),
  thumbnailUrl: z.string().optional(),
});

type ProjectFormData = z.infer<typeof projectFormSchema>;

export default function ProjectsManagement() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [deletingProjectId, setDeletingProjectId] = useState<string | null>(null);
  const [assigningProject, setAssigningProject] = useState<Project | null>(null);
  const [selectedPartnerId, setSelectedPartnerId] = useState<string>('');
  const [currentStep, setCurrentStep] = useState(1);

  const { data: projects, isLoading: projectsLoading } = useQuery<Project[]>({
    queryKey: ['/api/admin/projects'],
  });

  const { data: partners } = useQuery<Partner[]>({
    queryKey: ['/api/admin/partners'],
  });

  const addForm = useForm<ProjectFormData>({
    resolver: zodResolver(projectFormSchema),
    defaultValues: {
      nameEn: '',
      nameAr: '',
      descriptionEn: '',
      descriptionAr: '',
      techStack: '',
      requirementsEn: '',
      requirementsAr: '',
      thumbnailUrl: '',
    },
  });

  const editForm = useForm<ProjectFormData>({
    resolver: zodResolver(projectFormSchema),
  });

  const createProjectMutation = useMutation({
    mutationFn: async (data: ProjectFormData) => {
      const techStackArray = data.techStack.split(',').map(t => t.trim()).filter(Boolean);
      const response = await apiRequest('POST', '/api/admin/projects', {
        ...data,
        techStack: techStackArray,
        status: 'available',
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/projects'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/stats'] });
      setIsAddDialogOpen(false);
      setCurrentStep(1);
      addForm.reset();
      toast({
        title: 'تم إضافة المشروع بنجاح',
        description: 'تم حفظ المشروع الجديد في قاعدة البيانات',
      });
    },
    onError: () => {
      toast({
        title: 'خطأ في الإضافة',
        description: 'فشل في إضافة المشروع، يرجى المحاولة مرة أخرى',
        variant: 'destructive',
      });
    },
  });

  const updateProjectMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: ProjectFormData }) => {
      const techStackArray = data.techStack.split(',').map(t => t.trim()).filter(Boolean);
      const response = await apiRequest('PATCH', `/api/admin/projects/${id}`, {
        ...data,
        techStack: techStackArray,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/projects'] });
      setEditingProject(null);
      setCurrentStep(1);
      editForm.reset();
      toast({
        title: 'تم التحديث بنجاح',
        description: 'تم تحديث بيانات المشروع',
      });
    },
    onError: () => {
      toast({
        title: 'خطأ في التحديث',
        description: 'فشل في تحديث المشروع',
        variant: 'destructive',
      });
    },
  });

  const deleteProjectMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest('DELETE', `/api/admin/projects/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/projects'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/stats'] });
      setDeletingProjectId(null);
      toast({
        title: 'تم الحذف بنجاح',
        description: 'تم حذف المشروع من النظام',
      });
    },
    onError: () => {
      toast({
        title: 'خطأ في الحذف',
        description: 'فشل في حذف المشروع',
        variant: 'destructive',
      });
    },
  });

  const assignProjectMutation = useMutation({
    mutationFn: async ({ projectId, partnerId }: { projectId: string; partnerId: string }) => {
      const response = await apiRequest('PATCH', `/api/admin/projects/${projectId}/assign`, { partnerId });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/projects'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/stats'] });
      setAssigningProject(null);
      setSelectedPartnerId('');
      toast({
        title: 'تم التعيين بنجاح',
        description: 'تم تعيين المشروع للشريك المحدد',
      });
    },
    onError: () => {
      toast({
        title: 'خطأ في التعيين',
        description: 'فشل في تعيين المشروع',
        variant: 'destructive',
      });
    },
  });

  const handleAddProject = (data: ProjectFormData) => {
    createProjectMutation.mutate(data);
  };

  const handleEditProject = (data: ProjectFormData) => {
    if (editingProject) {
      updateProjectMutation.mutate({ id: editingProject.id, data });
    }
  };

  const handleDeleteProject = () => {
    if (deletingProjectId) {
      deleteProjectMutation.mutate(deletingProjectId);
    }
  };

  const handleAssignProject = () => {
    if (assigningProject && selectedPartnerId) {
      assignProjectMutation.mutate({ projectId: assigningProject.id, partnerId: selectedPartnerId });
    }
  };

  const openEditDialog = (project: Project) => {
    setEditingProject(project);
    setCurrentStep(1);
    editForm.reset({
      nameEn: project.nameEn,
      nameAr: project.nameAr,
      descriptionEn: project.descriptionEn,
      descriptionAr: project.descriptionAr,
      techStack: project.techStack.join(', '),
      requirementsEn: project.requirementsEn,
      requirementsAr: project.requirementsAr,
      thumbnailUrl: project.thumbnailUrl || '',
    });
  };

  const filteredProjects = projects?.filter(p => {
    const matchesSearch = p.nameAr.includes(searchQuery) || p.nameEn.includes(searchQuery);
    const matchesStatus = filterStatus === 'all' || p.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const ProjectFormSteps = ({ form, onSubmit, isEdit = false }: { form: any; onSubmit: any; isEdit?: boolean }) => {
    return (
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <Tabs value={`step-${currentStep}`} onValueChange={(v) => setCurrentStep(Number(v.split('-')[1]))}>
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="step-1" className="flex items-center gap-2">
              <Globe className="h-4 w-4" />
              <span>المعلومات الأساسية</span>
            </TabsTrigger>
            <TabsTrigger value="step-2" className="flex items-center gap-2">
              <Code className="h-4 w-4" />
              <span>التقنيات والمتطلبات</span>
            </TabsTrigger>
            <TabsTrigger value="step-3" className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              <span>الوصف التفصيلي</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="step-1" className="space-y-4 mt-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="nameEn" className="flex items-center gap-2">
                  <Globe className="h-4 w-4" />
                  اسم المشروع (English) *
                </Label>
                <Input
                  id="nameEn"
                  {...form.register('nameEn')}
                  placeholder="e.g., E-Commerce Platform"
                  className="text-left"
                  dir="ltr"
                />
                {form.formState.errors.nameEn && (
                  <p className="text-sm text-destructive">{form.formState.errors.nameEn.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="nameAr" className="flex items-center gap-2">
                  <Globe className="h-4 w-4" />
                  اسم المشروع (العربية) *
                </Label>
                <Input
                  id="nameAr"
                  {...form.register('nameAr')}
                  placeholder="مثال: منصة تجارة إلكترونية"
                  dir="rtl"
                />
                {form.formState.errors.nameAr && (
                  <p className="text-sm text-destructive">{form.formState.errors.nameAr.message}</p>
                )}
              </div>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="thumbnailUrl" className="flex items-center gap-2">
                <Image className="h-4 w-4" />
                رابط صورة المشروع (اختياري)
              </Label>
              <Input
                id="thumbnailUrl"
                {...form.register('thumbnailUrl')}
                placeholder="https://example.com/image.jpg"
                type="url"
                dir="ltr"
              />
            </div>
          </TabsContent>

          <TabsContent value="step-2" className="space-y-4 mt-6">
            <div className="space-y-2">
              <Label htmlFor="techStack" className="flex items-center gap-2">
                <Code className="h-4 w-4" />
                التقنيات المستخدمة *
              </Label>
              <Input
                id="techStack"
                {...form.register('techStack')}
                placeholder="React, Node.js, PostgreSQL, TypeScript"
                dir="ltr"
              />
              <p className="text-xs text-muted-foreground">افصل بين التقنيات بفاصلة (,)</p>
              {form.formState.errors.techStack && (
                <p className="text-sm text-destructive">{form.formState.errors.techStack.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="requirementsEn" className="flex items-center gap-2">
                <FileText className="h-4 w-4" />
                المتطلبات (English) *
              </Label>
              <Textarea
                id="requirementsEn"
                {...form.register('requirementsEn')}
                placeholder="List the project requirements in English..."
                rows={4}
                className="text-left resize-none"
                dir="ltr"
              />
              {form.formState.errors.requirementsEn && (
                <p className="text-sm text-destructive">{form.formState.errors.requirementsEn.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="requirementsAr" className="flex items-center gap-2">
                <FileText className="h-4 w-4" />
                المتطلبات (العربية) *
              </Label>
              <Textarea
                id="requirementsAr"
                {...form.register('requirementsAr')}
                placeholder="اكتب متطلبات المشروع بالعربية..."
                rows={4}
                className="resize-none"
                dir="rtl"
              />
              {form.formState.errors.requirementsAr && (
                <p className="text-sm text-destructive">{form.formState.errors.requirementsAr.message}</p>
              )}
            </div>
          </TabsContent>

          <TabsContent value="step-3" className="space-y-4 mt-6">
            <div className="space-y-2">
              <Label htmlFor="descriptionEn" className="flex items-center gap-2">
                <FileText className="h-4 w-4" />
                الوصف التفصيلي (English) *
              </Label>
              <Textarea
                id="descriptionEn"
                {...form.register('descriptionEn')}
                placeholder="Provide a detailed description of the project in English..."
                rows={5}
                className="text-left resize-none"
                dir="ltr"
              />
              {form.formState.errors.descriptionEn && (
                <p className="text-sm text-destructive">{form.formState.errors.descriptionEn.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="descriptionAr" className="flex items-center gap-2">
                <FileText className="h-4 w-4" />
                الوصف التفصيلي (العربية) *
              </Label>
              <Textarea
                id="descriptionAr"
                {...form.register('descriptionAr')}
                placeholder="قدم وصفاً تفصيلياً للمشروع بالعربية..."
                rows={5}
                className="resize-none"
                dir="rtl"
              />
              {form.formState.errors.descriptionAr && (
                <p className="text-sm text-destructive">{form.formState.errors.descriptionAr.message}</p>
              )}
            </div>
          </TabsContent>
        </Tabs>

        <DialogFooter className="flex gap-2">
          {currentStep > 1 && (
            <Button
              type="button"
              variant="outline"
              onClick={() => setCurrentStep(currentStep - 1)}
            >
              السابق
            </Button>
          )}
          {currentStep < 3 ? (
            <Button
              type="button"
              onClick={() => setCurrentStep(currentStep + 1)}
            >
              التالي
            </Button>
          ) : (
            <Button
              type="submit"
              disabled={createProjectMutation.isPending || updateProjectMutation.isPending}
              className="bg-gradient-to-r from-primary to-primary/80"
            >
              {(createProjectMutation.isPending || updateProjectMutation.isPending) && (
                <Loader2 className="ml-2 h-4 w-4 animate-spin" />
              )}
              {isEdit ? 'حفظ التعديلات' : 'إضافة المشروع'}
            </Button>
          )}
        </DialogFooter>
      </form>
    );
  };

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
            <h1 className="text-4xl font-bold text-foreground mb-2">إدارة المشاريع</h1>
            <p className="text-muted-foreground">إدارة وتتبع جميع المشاريع الرقمية</p>
          </motion.div>

          <Card className="p-6 backdrop-blur-xl bg-card/80 border-2 border-primary/10 shadow-xl">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-6">
              <div className="flex items-center gap-3 flex-1 w-full md:max-w-md">
                <div className="relative flex-1">
                  <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="البحث عن مشروع..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pr-10"
                  />
                </div>
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger className="w-[150px]">
                    <SelectValue placeholder="الحالة" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">كل الحالات</SelectItem>
                    <SelectItem value="available">متاح</SelectItem>
                    <SelectItem value="assigned">مُعيّن</SelectItem>
                    <SelectItem value="archived">مؤرشف</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant="secondary" className="text-sm px-3 py-1">
                  {filteredProjects?.length || 0} مشروع
                </Badge>
                <Dialog open={isAddDialogOpen} onOpenChange={(open) => {
                  setIsAddDialogOpen(open);
                  if (!open) setCurrentStep(1);
                }}>
                  <DialogTrigger asChild>
                    <Button className="bg-gradient-to-r from-primary to-primary/80">
                      <Plus className="ml-2 h-4 w-4" />
                      إضافة مشروع جديد
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto" dir="rtl">
                    <DialogHeader>
                      <DialogTitle className="text-2xl">إضافة مشروع جديد</DialogTitle>
                      <DialogDescription>
                        أضف مشروعاً رقمياً جديداً إلى النظام بكل المعلومات اللازمة
                      </DialogDescription>
                    </DialogHeader>
                    <ProjectFormSteps form={addForm} onSubmit={handleAddProject} />
                  </DialogContent>
                </Dialog>
              </div>
            </div>

            {projectsLoading ? (
              <div className="flex justify-center items-center py-16">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : (
              <div className="rounded-lg border border-border/50 overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <TableHead className="text-right">الاسم (عربي)</TableHead>
                      <TableHead className="text-right">الاسم (إنجليزي)</TableHead>
                      <TableHead className="text-right">التقنيات</TableHead>
                      <TableHead className="text-right">الحالة</TableHead>
                      <TableHead className="text-right">الشريك</TableHead>
                      <TableHead className="text-right">الإجراءات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredProjects && filteredProjects.length > 0 ? (
                      filteredProjects.map((project) => (
                        <TableRow key={project.id} className="hover:bg-muted/30">
                          <TableCell className="font-medium">{project.nameAr}</TableCell>
                          <TableCell className="text-muted-foreground">{project.nameEn}</TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-1">
                              {project.techStack.slice(0, 2).map((tech, idx) => (
                                <Badge key={idx} variant="outline" className="text-xs">
                                  {tech}
                                </Badge>
                              ))}
                              {project.techStack.length > 2 && (
                                <Badge variant="outline" className="text-xs">
                                  +{project.techStack.length - 2}
                                </Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant={
                              project.status === 'available' ? 'default' :
                              project.status === 'assigned' ? 'secondary' : 'outline'
                            }>
                              {project.status === 'available' ? 'متاح' :
                               project.status === 'assigned' ? 'مُسند' : 'مؤرشف'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {project.assignedPartnerId ? (
                              <span className="text-sm text-muted-foreground">
                                شريك #{project.assignedPartnerId.slice(0, 8)}
                              </span>
                            ) : (
                              <span className="text-sm text-muted-foreground">غير مُعين</span>
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => openEditDialog(project)}
                              >
                                <Edit className="h-3 w-3" />
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setAssigningProject(project)}
                                disabled={project.status === 'assigned'}
                              >
                                <UserPlus className="h-3 w-3" />
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setDeletingProjectId(project.id)}
                              >
                                <Trash2 className="h-3 w-3 text-destructive" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-16 text-muted-foreground">
                          {searchQuery || filterStatus !== 'all' ? 'لا توجد نتائج للبحث' : 'لا توجد مشاريع'}
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* Edit Dialog */}
      <Dialog open={!!editingProject} onOpenChange={(open) => {
        if (!open) {
          setEditingProject(null);
          setCurrentStep(1);
        }
      }}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto" dir="rtl">
          <DialogHeader>
            <DialogTitle className="text-2xl">تعديل المشروع</DialogTitle>
            <DialogDescription>
              قم بتحديث بيانات المشروع في النظام
            </DialogDescription>
          </DialogHeader>
          <ProjectFormSteps form={editForm} onSubmit={handleEditProject} isEdit={true} />
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deletingProjectId} onOpenChange={(open) => !open && setDeletingProjectId(null)}>
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle>هل أنت متأكد من الحذف؟</AlertDialogTitle>
            <AlertDialogDescription>
              هذا الإجراء لا يمكن التراجع عنه. سيتم حذف المشروع نهائياً من قاعدة البيانات.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteProject}
              disabled={deleteProjectMutation.isPending}
              className="bg-destructive hover:bg-destructive/90"
            >
              {deleteProjectMutation.isPending && <Loader2 className="ml-2 h-4 w-4 animate-spin" />}
              حذف المشروع
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Assign Partner Dialog */}
      <Dialog open={!!assigningProject} onOpenChange={(open) => !open && setAssigningProject(null)}>
        <DialogContent dir="rtl">
          <DialogHeader>
            <DialogTitle>تعيين شريك للمشروع</DialogTitle>
            <DialogDescription>
              اختر شريكاً لتعيينه في المشروع: {assigningProject?.nameAr}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>اختر الشريك</Label>
              <Select value={selectedPartnerId} onValueChange={setSelectedPartnerId}>
                <SelectTrigger>
                  <SelectValue placeholder="اختر شريكاً..." />
                </SelectTrigger>
                <SelectContent>
                  {partners && partners.length > 0 ? (
                    partners.map((partner) => (
                      <SelectItem key={partner.id} value={partner.id}>
                        {partner.companyName || `شريك #${partner.id.slice(0, 8)}`}
                      </SelectItem>
                    ))
                  ) : (
                    <SelectItem value="none" disabled>لا يوجد شركاء متاحين</SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setAssigningProject(null);
                setSelectedPartnerId('');
              }}
            >
              إلغاء
            </Button>
            <Button
              onClick={handleAssignProject}
              disabled={!selectedPartnerId || assignProjectMutation.isPending}
            >
              {assignProjectMutation.isPending && <Loader2 className="ml-2 h-4 w-4 animate-spin" />}
              تعيين الشريك
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
