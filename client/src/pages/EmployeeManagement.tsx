import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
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
import { Skeleton } from "@/components/ui/skeleton";
import {
  Users,
  Plus,
  Edit,
  Trash,
  Filter,
  ArrowLeft,
} from "lucide-react";
import { useLanguage } from "@/i18n";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { Employee } from "@shared/schema";

const employeeSchema = z.object({
  nameEn: z.string().min(1, "English name is required"),
  nameAr: z.string().min(1, "Arabic name is required"),
  email: z.string().email("Invalid email address"),
  phoneNumber: z.string().optional(),
  role: z.enum(["marketer", "content_manager", "blogger", "developer", "designer", "support"]),
  status: z.enum(["active", "inactive", "suspended"]),
  salary: z.string().optional(),
});

type EmployeeFormData = z.infer<typeof employeeSchema>;

export default function EmployeeManagement() {
  const { t, language, dir } = useLanguage();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const form = useForm<EmployeeFormData>({
    resolver: zodResolver(employeeSchema),
    defaultValues: {
      nameEn: "",
      nameAr: "",
      email: "",
      phoneNumber: "",
      role: "marketer",
      status: "active",
      salary: "",
    },
  });

  const { data: employees, isLoading } = useQuery<Employee[]>({
    queryKey: ["/api/employees"],
  });

  const addEmployeeMutation = useMutation({
    mutationFn: async (data: EmployeeFormData) => {
      await apiRequest("POST", "/api/employees", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/employees"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      setIsAddDialogOpen(false);
      form.reset();
      toast({
        title: t('employee.add.success'),
        description: t('employee.add.successDesc'),
      });
    },
    onError: () => {
      toast({
        title: t('employee.add.error'),
        description: t('employee.add.errorDesc'),
        variant: "destructive",
      });
    },
  });

  const editEmployeeMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<EmployeeFormData> }) => {
      await apiRequest("PATCH", `/api/employees/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/employees"] });
      setIsEditDialogOpen(false);
      setSelectedEmployee(null);
      form.reset();
      toast({
        title: t('employee.edit.success'),
        description: t('employee.edit.successDesc'),
      });
    },
    onError: () => {
      toast({
        title: t('employee.edit.error'),
        description: t('employee.edit.errorDesc'),
        variant: "destructive",
      });
    },
  });

  const deleteEmployeeMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/employees/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/employees"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      setIsDeleteDialogOpen(false);
      setSelectedEmployee(null);
      toast({
        title: t('employee.delete.success'),
        description: t('employee.delete.successDesc'),
      });
    },
    onError: () => {
      toast({
        title: t('employee.delete.error'),
        description: t('employee.delete.errorDesc'),
        variant: "destructive",
      });
    },
  });

  const handleAddEmployee = (data: EmployeeFormData) => {
    addEmployeeMutation.mutate(data);
  };

  const handleEditEmployee = (data: EmployeeFormData) => {
    if (selectedEmployee) {
      editEmployeeMutation.mutate({ id: selectedEmployee.id, data });
    }
  };

  const handleDeleteEmployee = () => {
    if (selectedEmployee) {
      deleteEmployeeMutation.mutate(selectedEmployee.id);
    }
  };

  const openEditDialog = (employee: Employee) => {
    setSelectedEmployee(employee);
    form.reset({
      nameEn: employee.nameEn,
      nameAr: employee.nameAr,
      email: employee.email,
      phoneNumber: employee.phoneNumber || "",
      role: employee.role,
      status: employee.status,
      salary: employee.salary || "",
    });
    setIsEditDialogOpen(true);
  };

  const openDeleteDialog = (employee: Employee) => {
    setSelectedEmployee(employee);
    setIsDeleteDialogOpen(true);
  };

  const filteredEmployees = employees?.filter((emp) => {
    const roleMatch = roleFilter === "all" || emp.role === roleFilter;
    const statusMatch = statusFilter === "all" || emp.status === statusFilter;
    return roleMatch && statusMatch;
  }) || [];

  const getRoleColor = (role: string) => {
    const colors: Record<string, string> = {
      marketer: "bg-blue-500/10 text-blue-500 border-blue-500/20",
      content_manager: "bg-purple-500/10 text-purple-500 border-purple-500/20",
      blogger: "bg-pink-500/10 text-pink-500 border-pink-500/20",
      developer: "bg-green-500/10 text-green-500 border-green-500/20",
      designer: "bg-orange-500/10 text-orange-500 border-orange-500/20",
      support: "bg-cyan-500/10 text-cyan-500 border-cyan-500/20",
    };
    return colors[role] || "bg-gray-500/10 text-gray-500 border-gray-500/20";
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      active: "bg-green-500/10 text-green-500 border-green-500/20",
      inactive: "bg-gray-500/10 text-gray-500 border-gray-500/20",
      suspended: "bg-red-500/10 text-red-500 border-red-500/20",
    };
    return colors[status] || "bg-gray-500/10 text-gray-500 border-gray-500/20";
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-amber-500/5" dir={dir}>
      <div className="max-w-7xl mx-auto px-6 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center gap-4 mb-4">
            <Button
              variant="outline"
              onClick={() => setLocation("/partner-dashboard")}
              className="border-amber-500/30 hover:bg-amber-500/10"
            >
              <ArrowLeft className={`h-4 w-4 ${language === 'ar' ? 'ml-2' : 'mr-2'}`} />
              {t('employee.backToDashboard')}
            </Button>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold text-foreground mb-2">
                {t('employee.title')}
              </h1>
              <p className="text-muted-foreground">{t('employee.subtitle')}</p>
            </div>
            <Button
              onClick={() => {
                form.reset();
                setIsAddDialogOpen(true);
              }}
              className="bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-black font-bold"
            >
              <Plus className={`h-4 w-4 ${language === 'ar' ? 'ml-2' : 'mr-2'}`} />
              {t('employee.addEmployee')}
            </Button>
          </div>
        </motion.div>

        <Card className="p-6 backdrop-blur-xl bg-card/80 border-2 border-amber-500/10">
          <div className="flex items-center gap-4 mb-6">
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium">{t('employee.filters')}:</span>
            </div>
            <Select value={roleFilter} onValueChange={setRoleFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder={t('employee.filterByRole')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('employee.allRoles')}</SelectItem>
                <SelectItem value="marketer">{t('employee.role.marketer')}</SelectItem>
                <SelectItem value="content_manager">{t('employee.role.content_manager')}</SelectItem>
                <SelectItem value="blogger">{t('employee.role.blogger')}</SelectItem>
                <SelectItem value="developer">{t('employee.role.developer')}</SelectItem>
                <SelectItem value="designer">{t('employee.role.designer')}</SelectItem>
                <SelectItem value="support">{t('employee.role.support')}</SelectItem>
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder={t('employee.filterByStatus')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('employee.allStatuses')}</SelectItem>
                <SelectItem value="active">{t('employee.status.active')}</SelectItem>
                <SelectItem value="inactive">{t('employee.status.inactive')}</SelectItem>
                <SelectItem value="suspended">{t('employee.status.suspended')}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : filteredEmployees.length === 0 ? (
            <div className="text-center py-12">
              <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">{t('employee.noEmployees')}</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('employee.table.name')}</TableHead>
                    <TableHead>{t('employee.table.email')}</TableHead>
                    <TableHead>{t('employee.table.phone')}</TableHead>
                    <TableHead>{t('employee.table.role')}</TableHead>
                    <TableHead>{t('employee.table.status')}</TableHead>
                    <TableHead>{t('employee.table.salary')}</TableHead>
                    <TableHead className="text-right">{t('employee.table.actions')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredEmployees.map((employee) => (
                    <TableRow key={employee.id}>
                      <TableCell className="font-medium">
                        <div>
                          <div>{language === 'ar' ? employee.nameAr : employee.nameEn}</div>
                          <div className="text-xs text-muted-foreground">
                            {language === 'ar' ? employee.nameEn : employee.nameAr}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>{employee.email}</TableCell>
                      <TableCell>{employee.phoneNumber || '-'}</TableCell>
                      <TableCell>
                        <Badge className={getRoleColor(employee.role)}>
                          {t(`employee.role.${employee.role}`)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(employee.status)}>
                          {t(`employee.status.${employee.status}`)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {employee.salary ? `$${parseFloat(employee.salary).toLocaleString()}` : '-'}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openEditDialog(employee)}
                            className="border-amber-500/30 hover:bg-amber-500/10"
                          >
                            <Edit className="h-3 w-3" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openDeleteDialog(employee)}
                            className="border-red-500/30 hover:bg-red-500/10 text-red-500"
                          >
                            <Trash className="h-3 w-3" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </Card>
      </div>

      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="sm:max-w-[600px]" dir={dir}>
          <DialogHeader>
            <DialogTitle>{t('employee.addEmployee')}</DialogTitle>
            <DialogDescription>{t('employee.addEmployeeDesc')}</DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleAddEmployee)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="nameEn"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('employee.form.nameEn')}</FormLabel>
                      <FormControl>
                        <Input placeholder="John Doe" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="nameAr"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('employee.form.nameAr')}</FormLabel>
                      <FormControl>
                        <Input placeholder="جون دو" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('employee.form.email')}</FormLabel>
                    <FormControl>
                      <Input type="email" placeholder="john@example.com" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="phoneNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('employee.form.phone')}</FormLabel>
                    <FormControl>
                      <Input placeholder="+1234567890" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="role"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('employee.form.role')}</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="marketer">{t('employee.role.marketer')}</SelectItem>
                          <SelectItem value="content_manager">{t('employee.role.content_manager')}</SelectItem>
                          <SelectItem value="blogger">{t('employee.role.blogger')}</SelectItem>
                          <SelectItem value="developer">{t('employee.role.developer')}</SelectItem>
                          <SelectItem value="designer">{t('employee.role.designer')}</SelectItem>
                          <SelectItem value="support">{t('employee.role.support')}</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="status"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('employee.form.status')}</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="active">{t('employee.status.active')}</SelectItem>
                          <SelectItem value="inactive">{t('employee.status.inactive')}</SelectItem>
                          <SelectItem value="suspended">{t('employee.status.suspended')}</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={form.control}
                name="salary"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('employee.form.salary')}</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="5000" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsAddDialogOpen(false)}
                >
                  {t('employee.form.cancel')}
                </Button>
                <Button
                  type="submit"
                  disabled={addEmployeeMutation.isPending}
                  className="bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-black font-bold"
                >
                  {addEmployeeMutation.isPending ? t('employee.form.adding') : t('employee.form.add')}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[600px]" dir={dir}>
          <DialogHeader>
            <DialogTitle>{t('employee.editEmployee')}</DialogTitle>
            <DialogDescription>{t('employee.editEmployeeDesc')}</DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleEditEmployee)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="nameEn"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('employee.form.nameEn')}</FormLabel>
                      <FormControl>
                        <Input placeholder="John Doe" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="nameAr"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('employee.form.nameAr')}</FormLabel>
                      <FormControl>
                        <Input placeholder="جون دو" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('employee.form.email')}</FormLabel>
                    <FormControl>
                      <Input type="email" placeholder="john@example.com" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="phoneNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('employee.form.phone')}</FormLabel>
                    <FormControl>
                      <Input placeholder="+1234567890" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="role"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('employee.form.role')}</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="marketer">{t('employee.role.marketer')}</SelectItem>
                          <SelectItem value="content_manager">{t('employee.role.content_manager')}</SelectItem>
                          <SelectItem value="blogger">{t('employee.role.blogger')}</SelectItem>
                          <SelectItem value="developer">{t('employee.role.developer')}</SelectItem>
                          <SelectItem value="designer">{t('employee.role.designer')}</SelectItem>
                          <SelectItem value="support">{t('employee.role.support')}</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="status"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('employee.form.status')}</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="active">{t('employee.status.active')}</SelectItem>
                          <SelectItem value="inactive">{t('employee.status.inactive')}</SelectItem>
                          <SelectItem value="suspended">{t('employee.status.suspended')}</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={form.control}
                name="salary"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('employee.form.salary')}</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="5000" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsEditDialogOpen(false)}
                >
                  {t('employee.form.cancel')}
                </Button>
                <Button
                  type="submit"
                  disabled={editEmployeeMutation.isPending}
                  className="bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-black font-bold"
                >
                  {editEmployeeMutation.isPending ? t('employee.form.saving') : t('employee.form.save')}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent dir={dir}>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('employee.deleteConfirm')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('employee.deleteConfirmDesc')}
              {selectedEmployee && (
                <span className="font-medium text-foreground">
                  {' '}{language === 'ar' ? selectedEmployee.nameAr : selectedEmployee.nameEn}
                </span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('employee.form.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteEmployee}
              disabled={deleteEmployeeMutation.isPending}
              className="bg-red-500 hover:bg-red-600"
            >
              {deleteEmployeeMutation.isPending ? t('employee.form.deleting') : t('employee.form.delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
