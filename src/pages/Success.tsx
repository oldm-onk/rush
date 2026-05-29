import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { CheckCircle, Download, Printer } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

interface RegistrationDetails {
  id: string;
  school_id: string;
  school_email: string;
  representative_name: string;
  representative_phone: string;
  non_participants: number;
  veg_coupons: number;
  non_veg_coupons: number;
  status: string;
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

const Success = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const stateData = location.state as { registrationId: string; schoolName: string } | null;
  
  const [registration, setRegistration] = useState<RegistrationDetails | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!stateData?.registrationId) {
      navigate('/');
      return;
    }
    
    fetchRegistrationDetails();
  }, [stateData, navigate]);

  const fetchRegistrationDetails = async () => {
    if (!stateData?.registrationId) return;
    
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
        .eq('id', stateData.registrationId)
        .single();

      if (error) throw error;
      setRegistration(data);
    } catch (error) {
      console.error('Error fetching registration:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPDF = () => {
    // This would integrate with a PDF generation service
    alert('PDF download functionality will be implemented with backend integration');
  };

  const getTotalParticipants = () => {
    if (!registration) return 0;
    return registration.event_registrations.reduce((total, event) => total + event.participant_count, 0);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary/10 to-secondary/10 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p>Loading registration details...</p>
        </div>
      </div>
    );
  }

  if (!registration) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary/10 to-secondary/10 flex items-center justify-center">
        <Card className="max-w-md">
          <CardContent className="text-center p-6">
            <p>Registration not found</p>
            <Button onClick={() => navigate('/')} className="mt-4">
              Go to Home
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/10 to-secondary/10 p-4">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Success Header */}
        <Card className="text-center">
          <CardContent className="p-6">
            <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
            <h1 className="text-3xl font-bold text-green-600 mb-2">
              Registration Successful!
            </h1>
            <p className="text-lg text-muted-foreground">
              Thank you for registering for LaFEST 2K25
            </p>
            <p className="text-sm text-muted-foreground mt-2">
              Registration ID: {registration.id}
            </p>
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <Card>
          <CardContent className="p-6">
            <div className="flex flex-wrap gap-4 justify-center">
              <Button onClick={handlePrint} variant="outline" className="flex items-center gap-2">
                <Printer className="h-4 w-4" />
                Print Registration
              </Button>
              <Button onClick={handleDownloadPDF} variant="outline" className="flex items-center gap-2">
                <Download className="h-4 w-4" />
                Download PDF
              </Button>
              <Button onClick={() => navigate('/')} variant="default">
                Back to Home
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Registration Summary */}
        <Card>
          <CardHeader>
            <CardTitle>Registration Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* School Information */}
            <div>
              <h3 className="text-lg font-semibold mb-3">School Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <span className="font-medium">School:</span> {registration.schools.name}
                </div>
                <div>
                  <span className="font-medium">Email:</span> {registration.school_email}
                </div>
                <div>
                  <span className="font-medium">Representative:</span> {registration.representative_name}
                </div>
                <div>
                  <span className="font-medium">Phone:</span> {registration.representative_phone}
                </div>
              </div>
            </div>

            <Separator />

            {/* Events */}
            <div>
              <h3 className="text-lg font-semibold mb-3">
                Registered Events ({registration.event_registrations.length})
              </h3>
              <div className="space-y-4">
                {registration.event_registrations.map((eventReg, index) => (
                  <div key={index} className="border rounded-lg p-4">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="font-semibold">{eventReg.events.name}</h4>
                      <Badge variant="secondary">
                        {eventReg.participant_count} participants
                      </Badge>
                    </div>
                    
                    <div className="mb-3">
                      <span className="font-medium">Event Leader:</span> {eventReg.leader_name} ({eventReg.leader_phone})
                    </div>
                    
                    <div>
                      <span className="font-medium">Participants:</span>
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
              <h3 className="text-lg font-semibold mb-3">
                Accompanying Teachers ({registration.teachers.length})
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {registration.teachers.map((teacher, index) => (
                  <div key={index} className="flex justify-between">
                    <span>{teacher.name}</span>
                    <span className="text-muted-foreground">{teacher.phone}</span>
                  </div>
                ))}
              </div>
            </div>

            <Separator />

            {/* Summary Statistics */}
            <div>
              <h3 className="text-lg font-semibold mb-3">Summary</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-primary">{getTotalParticipants()}</div>
                  <div className="text-sm text-muted-foreground">Total Participants</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-primary">{registration.non_participants}</div>
                  <div className="text-sm text-muted-foreground">Non-Participants</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-primary">{registration.veg_coupons}</div>
                  <div className="text-sm text-muted-foreground">🥗 Veg Coupons</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-primary">{registration.non_veg_coupons}</div>
                  <div className="text-sm text-muted-foreground">🍗 Non-Veg Coupons</div>
                </div>
              </div>
            </div>

            <Separator />

            {/* Registration Details */}
            <div className="text-sm text-muted-foreground">
              <p>Registration Date: {new Date(registration.created_at).toLocaleString()}</p>
              <p>Status: <Badge variant="outline">{registration.status}</Badge></p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Success;