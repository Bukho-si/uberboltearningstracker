import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ArrowLeft, Download, Users, Sparkles, MessageSquare, CheckCircle, Lock } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

type Status = "new" | "contacted" | "in_discussion" | "closed" | "rejected";

interface Enquiry {
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
  type: string;
  message: string;
  status: string;
  created_at: string;
}

const STATUS_CONFIG: Record<Status, { label: string; className: string }> = {
  new: { label: "New", className: "bg-blue-500/20 text-blue-400 border-blue-500/30" },
  contacted: { label: "Contacted", className: "bg-orange-500/20 text-orange-400 border-orange-500/30" },
  in_discussion: { label: "In Discussion", className: "bg-purple-500/20 text-purple-400 border-purple-500/30" },
  closed: { label: "Closed", className: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30" },
  rejected: { label: "Rejected", className: "bg-red-500/20 text-red-400 border-red-500/30" },
};

function AdminPasswordGate({ onAuthenticated }: { onAuthenticated: () => void }) {
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("verify-admin", {
        body: { password },
      });
      if (error) throw error;
      if (data?.valid) {
        sessionStorage.setItem("admin_authenticated", "true");
        onAuthenticated();
      } else {
        toast.error("Incorrect password");
      }
    } catch {
      toast.error("Failed to verify password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardContent className="pt-6 space-y-4">
          <div className="flex flex-col items-center gap-2 text-center">
            <Lock className="w-8 h-8 text-muted-foreground" />
            <h1 className="text-lg font-bold">Admin Access</h1>
            <p className="text-sm text-muted-foreground">Enter the admin password to continue</p>
          </div>
          <form onSubmit={handleSubmit} className="space-y-3">
            <Input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoFocus
            />
            <Button type="submit" className="w-full" disabled={loading || !password}>
              {loading ? "Verifying…" : "Enter"}
            </Button>
          </form>
          <Button variant="ghost" size="sm" className="w-full" onClick={() => navigate("/")}>
            <ArrowLeft className="w-4 h-4 mr-1" /> Back to app
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

function AdminDashboard() {
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const fetchEnquiries = async () => {
    const { data, error } = await supabase
      .from("partnership_enquiries")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) {
      toast.error("Failed to load enquiries");
    } else {
      setEnquiries((data as Enquiry[]) || []);
    }
    setLoading(false);
  };

  useEffect(() => { fetchEnquiries(); }, []);

  const updateStatus = async (id: string, status: string) => {
    const { error } = await supabase
      .from("partnership_enquiries")
      .update({ status })
      .eq("id", id);
    if (error) {
      toast.error("Failed to update status");
    } else {
      setEnquiries((prev) => prev.map((e) => (e.id === id ? { ...e, status } : e)));
      toast.success(`Status updated to ${STATUS_CONFIG[status as Status]?.label || status}`);
    }
  };

  const exportCSV = () => {
    const headers = ["full_name", "phone", "email", "type", "message", "status", "created_at"];
    const rows = enquiries.map((e) =>
      headers.map((h) => `"${(e[h as keyof Enquiry] ?? "").toString().replace(/"/g, '""')}"`)
    );
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `enquiries-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const total = enquiries.length;
  const newCount = enquiries.filter((e) => e.status === "new").length;
  const inDiscussion = enquiries.filter((e) => e.status === "in_discussion").length;
  const closed = enquiries.filter((e) => e.status === "closed").length;

  return (
    <div className="min-h-screen bg-background text-foreground p-4 md:p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate("/")}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h1 className="text-xl font-bold">Partnership Enquiries</h1>
        </div>
        <Button variant="outline" size="sm" onClick={exportCSV} className="gap-2">
          <Download className="w-4 h-4" /> Export CSV
        </Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <Users className="w-8 h-8 text-muted-foreground" />
            <div><p className="text-2xl font-bold">{total}</p><p className="text-xs text-muted-foreground">Total</p></div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <Sparkles className="w-8 h-8 text-blue-400" />
            <div><p className="text-2xl font-bold">{newCount}</p><p className="text-xs text-muted-foreground">New</p></div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <MessageSquare className="w-8 h-8 text-purple-400" />
            <div><p className="text-2xl font-bold">{inDiscussion}</p><p className="text-xs text-muted-foreground">In Discussion</p></div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <CheckCircle className="w-8 h-8 text-emerald-400" />
            <div><p className="text-2xl font-bold">{closed}</p><p className="text-xs text-muted-foreground">Closed</p></div>
          </CardContent>
        </Card>
      </div>

      {loading ? (
        <p className="text-muted-foreground text-center py-12">Loading…</p>
      ) : enquiries.length === 0 ? (
        <p className="text-muted-foreground text-center py-12">No enquiries yet.</p>
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead className="hidden md:table-cell">Email</TableHead>
                  <TableHead className="hidden md:table-cell">Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="hidden lg:table-cell">Message</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {enquiries.map((e) => {
                  const cfg = STATUS_CONFIG[e.status as Status] || STATUS_CONFIG.new;
                  return (
                    <TableRow key={e.id}>
                      <TableCell className="font-medium">{e.full_name}</TableCell>
                      <TableCell>{e.phone}</TableCell>
                      <TableCell className="hidden md:table-cell">{e.email || "—"}</TableCell>
                      <TableCell className="hidden md:table-cell text-xs">{e.type}</TableCell>
                      <TableCell><Badge className={cfg.className}>{cfg.label}</Badge></TableCell>
                      <TableCell className="hidden lg:table-cell max-w-[200px] truncate text-xs text-muted-foreground">{e.message}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {e.status === "new" && (
                            <Button size="sm" variant="outline" className="text-xs" onClick={() => updateStatus(e.id, "contacted")}>
                              Mark Contacted
                            </Button>
                          )}
                          <Select value={e.status} onValueChange={(v) => updateStatus(e.id, v)}>
                            <SelectTrigger className="w-[130px] h-8 text-xs"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              {Object.entries(STATUS_CONFIG).map(([key, val]) => (
                                <SelectItem key={key} value={key}>{val.label}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default function Admin() {
  const [authenticated, setAuthenticated] = useState(() => sessionStorage.getItem("admin_authenticated") === "true");

  if (!authenticated) {
    return <AdminPasswordGate onAuthenticated={() => setAuthenticated(true)} />;
  }

  return <AdminDashboard />;
}
