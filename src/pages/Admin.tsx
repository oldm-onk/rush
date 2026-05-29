import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Eye, Printer, Download, Search, Moon, Sun, LogOut } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface RegistrationData {
  id: string;
  school_id: string;
  school_email: string;
  representative_name: string;
  representative_phone: string;
  non_participants: number;
  veg_coupons: number;
  non_veg_coupons: number;
  status: string;
  email_sent: boolean;
  created_at: string;
  schools: { name: string };
  event_registrations: Array<{
    event_id: string;
    leader_name: string;
    leader_phone: string;
    participant_count: number;
    events: { name: string };
    participants: Array<{
      name: string;
      phone: string;
      is_leader: boolean;
    }>;
  }>;
  teachers: Array<{
    name: string;
    phone: string;
  }>;
}

const Admin = () => {
  const { toast } = useToast();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [registrations, setRegistrations] = useState<RegistrationData[]>([]);
  const [filteredRegistrations, setFilteredRegistrations] = useState<RegistrationData[]>([]);
  const [selectedRegistration, setSelectedRegistration] = useState<RegistrationData | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [eventFilter, setEventFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [darkMode, setDarkMode] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isLoggedIn) {
      fetchRegistrations();
    }
  }, [isLoggedIn]);

  useEffect(() => {
    filterRegistrations();
  }, [registrations, searchTerm, eventFilter, statusFilter]);

  const handleLogin = () => {
    if (username === 'aaryanautism' && password === '#aaryanlovesamithbuggingthecode') {
      setIsLoggedIn(true);
      toast({
        title: "Success",
        description: "Welcome to Admin Panel",
      });
    } else {
      toast({
        title: "Error",
        description: "Invalid credentials",
        variant: "destructive"
      });
    }
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setUsername('');
    setPassword('');
    setSelectedRegistration(null);
  };

  const fetchRegistrations = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('registrations')
        .select(`
          *,
          schools:school_id (name),
          event_registrations (
            *,
            events:event_id (name),
            participants (*)
          ),
          teachers (*)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setRegistrations(data || []);
    } catch (error) {
      console.error('Error fetching registrations:', error);
      toast({
        title: "Error",
        description: "Failed to load registrations",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const filterRegistrations = () => {
    let filtered = registrations;

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(reg => 
        reg.schools.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        reg.school_email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        reg.representative_name.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Event filter
    if (eventFilter !== 'all') {
      filtered = filtered.filter(reg =>
        reg.event_registrations.some(eventReg => eventReg.event_id === eventFilter)
      );
    }

    // Status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(reg => reg.status === statusFilter);
    }

    setFilteredRegistrations(filtered);
  };

  const handlePrintRegistration = (registration: RegistrationData) => {
    setSelectedRegistration(registration);
    setTimeout(() => window.print(), 100);
  };

  const handleDownloadPDF = (registration: RegistrationData) => {
    // This would integrate with PDF generation
    toast({
      title: "Info",
      description: "PDF download functionality requires backend integration",
      variant: "default"
    });
  };

  const handleDownloadAllPDFs = () => {
    toast({
      title: "Info",
      description: "Bulk PDF download functionality requires backend integration",
      variant: "default"
    });
  };

  const getTotalParticipants = (registration: RegistrationData) => {
    return registration.event_registrations.reduce((total, event) => total + event.participant_count, 0);
  };

  const getUniqueEvents = () => {
    const events = new Set<string>();
    registrations.forEach(reg => {
      reg.event_registrations.forEach(eventReg => {
        events.add(eventReg.events.name);
      });
    });
    return Array.from(events);
  };

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary/10 to-secondary/10 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="text-center">Admin Login</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter username"
              />
            </div>
            <div>
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                onKeyPress={(e) => e.key === 'Enter' && handleLogin()}
              />
            </div>
            <Button onClick={handleLogin} className="w-full">
              Login
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className={`min-h-screen ${darkMode ? 'dark' : ''} bg-gradient-to-br from-primary/10 to-secondary/10 p-4`}>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-2xl">LaFEST 2K25 Admin Dashboard</CardTitle>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setDarkMode(!darkMode)}
                >
                  {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                </Button>
                <Button variant="outline" size="sm" onClick={handleDownloadAllPDFs}>
                  <Download className="h-4 w-4 mr-2" />
                  Download All PDFs
                </Button>
                <Button variant="outline" size="sm" onClick={handleLogout}>
                  <LogOut className="h-4 w-4 mr-2" />
                  Logout
                </Button>
              </div>
            </div>
          </CardHeader>
        </Card>

        {/* Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-primary">{registrations.length}</div>
              <div className="text-sm text-muted-foreground">Total Registrations</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-primary">
                {registrations.reduce((total, reg) => total + getTotalParticipants(reg), 0)}
              </div>
              <div className="text-sm text-muted-foreground">Total Participants</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-primary">
                {registrations.filter(reg => reg.email_sent).length}
              </div>
              <div className="text-sm text-muted-foreground">Emails Sent</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-primary">
                {registrations.reduce((total, reg) => total + reg.veg_coupons + reg.non_veg_coupons, 0)}
              </div>
              <div className="text-sm text-muted-foreground">Total Food Coupons</div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="p-4">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <Label htmlFor="search">Search</Label>
                <div className="relative">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="search"
                    placeholder="Search schools, emails..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-8"
                  />
                </div>
              </div>
              <div>
                <Label>Event Filter</Label>
                <Select value={eventFilter} onValueChange={setEventFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="All Events" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Events</SelectItem>
                    {getUniqueEvents().map(event => (
                      <SelectItem key={event} value={event}>{event}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Status Filter</Label>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="All Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="confirmed">Confirmed</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-end">
                <Button onClick={fetchRegistrations} disabled={loading}>
                  {loading ? 'Refreshing...' : 'Refresh'}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Registrations List */}
        <Card>
          <CardHeader>
            <CardTitle>
              Registrations ({filteredRegistrations.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
                <p>Loading registrations...</p>
              </div>
            ) : filteredRegistrations.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No registrations found
              </div>
            ) : (
              <div className="space-y-4">
                {filteredRegistrations.map((registration) => (
                  <div key={registration.id} className="border rounded-lg p-4">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h3 className="font-semibold text-lg">{registration.schools.name}</h3>
                        <p className="text-sm text-muted-foreground">
                          {registration.school_email} • {registration.representative_name}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={registration.email_sent ? "default" : "secondary"}>
                          {registration.email_sent ? "Email Sent" : "Email Pending"}
                        </Badge>
                        <Badge variant="outline">{registration.status}</Badge>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                      <div className="text-center">
                        <div className="text-lg font-semibold">{getTotalParticipants(registration)}</div>
                        <div className="text-xs text-muted-foreground">Participants</div>
                      </div>
                      <div className="text-center">
                        <div className="text-lg font-semibold">{registration.event_registrations.length}</div>
                        <div className="text-xs text-muted-foreground">Events</div>
                      </div>
                      <div className="text-center">
                        <div className="text-lg font-semibold">{registration.teachers.length}</div>
                        <div className="text-xs text-muted-foreground">Teachers</div>
                      </div>
                      <div className="text-center">
                        <div className="text-lg font-semibold">
                          {registration.veg_coupons + registration.non_veg_coupons}
                        </div>
                        <div className="text-xs text-muted-foreground">Food Coupons</div>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 mb-4">
                      {registration.event_registrations.map((eventReg, index) => (
                        <Badge key={index} variant="outline">
                          {eventReg.events.name} ({eventReg.participant_count})
                        </Badge>
                      ))}
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="text-sm text-muted-foreground">
                        Registered: {new Date(registration.created_at).toLocaleDateString()}
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setSelectedRegistration(registration)}
                        >
                          <Eye className="h-4 w-4 mr-2" />
                          View Details
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handlePrintRegistration(registration)}
                        >
                          <Printer className="h-4 w-4 mr-2" />
                          Print
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDownloadPDF(registration)}
                        >
                          <Download className="h-4 w-4 mr-2" />
                          PDF
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Detailed View Modal */}
        {selectedRegistration && (
          <Card className="fixed inset-4 z-50 overflow-auto bg-background border shadow-lg">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Registration Details - {selectedRegistration.schools.name}</CardTitle>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedRegistration(null)}
                >
                  Close
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* School Information */}
              <div>
                <h3 className="text-lg font-semibold mb-3">School Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div><span className="font-medium">School:</span> {selectedRegistration.schools.name}</div>
                  <div><span className="font-medium">Email:</span> {selectedRegistration.school_email}</div>
                  <div><span className="font-medium">Representative:</span> {selectedRegistration.representative_name}</div>
                  <div><span className="font-medium">Phone:</span> {selectedRegistration.representative_phone}</div>
                </div>
              </div>

              <Separator />

              {/* Events */}
              <div>
                <h3 className="text-lg font-semibold mb-3">Events ({selectedRegistration.event_registrations.length})</h3>
                <div className="space-y-4">
                  {selectedRegistration.event_registrations.map((eventReg, index) => (
                    <div key={index} className="border rounded-lg p-4">
                      <h4 className="font-semibold mb-2">{eventReg.events.name}</h4>
                      <p className="mb-2">
                        <span className="font-medium">Leader:</span> {eventReg.leader_name} ({eventReg.leader_phone})
                      </p>
                      <div>
                        <span className="font-medium">Participants ({eventReg.participant_count}):</span>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mt-2">
                          {eventReg.participants.map((participant, pIndex) => (
                            <div key={pIndex} className="text-sm">
                              {participant.name} - {participant.phone}
                              {participant.is_leader && <Badge variant="outline" className="ml-2">Leader</Badge>}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <Separator />

              {/* Teachers */}
              <div>
                <h3 className="text-lg font-semibold mb-3">Teachers ({selectedRegistration.teachers.length})</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {selectedRegistration.teachers.map((teacher, index) => (
                    <div key={index} className="flex justify-between">
                      <span>{teacher.name}</span>
                      <span className="text-muted-foreground">{teacher.phone}</span>
                    </div>
                  ))}
                </div>
              </div>

              <Separator />

              {/* Additional Info */}
              <div>
                <h3 className="text-lg font-semibold mb-3">Additional Information</h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  <div className="text-center">
                    <div className="text-lg font-bold">{selectedRegistration.non_participants}</div>
                    <div className="text-sm text-muted-foreground">Non-Participants</div>
                  </div>
                  <div className="text-center">
                    <div className="text-lg font-bold">{selectedRegistration.veg_coupons}</div>
                    <div className="text-sm text-muted-foreground">🥗 Veg Coupons</div>
                  </div>
                  <div className="text-center">
                    <div className="text-lg font-bold">{selectedRegistration.non_veg_coupons}</div>
                    <div className="text-sm text-muted-foreground">🍗 Non-Veg Coupons</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default Admin;