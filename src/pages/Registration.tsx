import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface Event {
  id: string;
  name: string;
  min_participants: number;
  max_participants: number;
  notes: string;
  teams_of_two: boolean;
  exact_number: boolean;
}

interface Participant {
  name: string;
  phone: string;
}

interface Teacher {
  name: string;
  phone: string;
}

interface EventRegistration {
  eventId: string;
  participants: Participant[];
  leaderName: string;
  leaderPhone: string;
}

const Registration = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  
  const schoolData = location.state as { schoolId: string; schoolName: string } | null;
  
  const [events, setEvents] = useState<Event[]>([]);
  const [selectedEvents, setSelectedEvents] = useState<string[]>([]);
  const [eventRegistrations, setEventRegistrations] = useState<Record<string, EventRegistration>>({});
  const [schoolEmail, setSchoolEmail] = useState('');
  const [repName, setRepName] = useState('');
  const [repPhone, setRepPhone] = useState('');
  const [teachers, setTeachers] = useState<Teacher[]>([{ name: '', phone: '' }, { name: '', phone: '' }, { name: '', phone: '' }]);
  const [nonParticipants, setNonParticipants] = useState(0);
  const [vegCoupons, setVegCoupons] = useState(0);
  const [nonVegCoupons, setNonVegCoupons] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!schoolData) {
      navigate('/');
      return;
    }
    
    fetchEvents();
  }, [schoolData, navigate]);

  const fetchEvents = async () => {
    const { data, error } = await supabase
      .from('events')
      .select('*')
      .order('name');
    
    if (error) {
      toast({
        title: "Error",
        description: "Failed to load events",
        variant: "destructive"
      });
      return;
    }
    
    setEvents(data || []);
  };

  const handleEventSelection = (eventId: string, checked: boolean) => {
    if (checked) {
      setSelectedEvents([...selectedEvents, eventId]);
      const event = events.find(e => e.id === eventId);
      if (event) {
        const initialCount = event.exact_number ? event.max_participants : event.min_participants;
        setEventRegistrations(prev => ({
          ...prev,
          [eventId]: {
            eventId,
            participants: Array(initialCount).fill(null).map(() => ({ name: '', phone: '' })),
            leaderName: '',
            leaderPhone: ''
          }
        }));
      }
    } else {
      setSelectedEvents(selectedEvents.filter(id => id !== eventId));
      const newRegistrations = { ...eventRegistrations };
      delete newRegistrations[eventId];
      setEventRegistrations(newRegistrations);
    }
  };

  const updateParticipantCount = (eventId: string, count: number) => {
    const event = events.find(e => e.id === eventId);
    if (!event) return;

    // Validate count based on event rules
    if (count < event.min_participants || count > event.max_participants) return;
    if (event.teams_of_two && count % 2 !== 0) return;
    if (event.exact_number && count !== event.max_participants) return;

    setEventRegistrations(prev => ({
      ...prev,
      [eventId]: {
        ...prev[eventId],
        participants: Array(count).fill(null).map((_, index) => 
          prev[eventId]?.participants[index] || { name: '', phone: '' }
        )
      }
    }));
  };

  const updateParticipant = (eventId: string, index: number, field: 'name' | 'phone', value: string) => {
    setEventRegistrations(prev => ({
      ...prev,
      [eventId]: {
        ...prev[eventId],
        participants: prev[eventId].participants.map((p, i) => 
          i === index ? { ...p, [field]: value } : p
        )
      }
    }));
  };

  const updateEventLeader = (eventId: string, field: 'leaderName' | 'leaderPhone', value: string) => {
    setEventRegistrations(prev => ({
      ...prev,
      [eventId]: {
        ...prev[eventId],
        [field]: value
      }
    }));
  };

  const updateTeacher = (index: number, field: 'name' | 'phone', value: string) => {
    setTeachers(prev => prev.map((t, i) => i === index ? { ...t, [field]: value } : t));
  };

  const validateForm = () => {
    if (selectedEvents.length < 3) {
      toast({
        title: "Validation Error",
        description: "Please select at least 3 events",
        variant: "destructive"
      });
      return false;
    }

    if (!schoolEmail || !repName || !repPhone) {
      toast({
        title: "Validation Error",
        description: "Please fill in all school contact information",
        variant: "destructive"
      });
      return false;
    }

    // Validate teachers
    const emptyTeachers = teachers.filter(t => !t.name || !t.phone);
    if (emptyTeachers.length > 0) {
      toast({
        title: "Validation Error",
        description: "Please fill in all teacher information (exactly 3 required)",
        variant: "destructive"
      });
      return false;
    }

    // Validate event registrations
    for (const eventId of selectedEvents) {
      const registration = eventRegistrations[eventId];
      if (!registration.leaderName || !registration.leaderPhone) {
        const eventName = events.find(e => e.id === eventId)?.name;
        toast({
          title: "Validation Error",
          description: `Please fill in leader information for ${eventName}`,
          variant: "destructive"
        });
        return false;
      }

      const emptyParticipants = registration.participants.filter(p => !p.name || !p.phone);
      if (emptyParticipants.length > 0) {
        const eventName = events.find(e => e.id === eventId)?.name;
        toast({
          title: "Validation Error",
          description: `Please fill in all participant information for ${eventName}`,
          variant: "destructive"
        });
        return false;
      }
    }

    // Check for duplicate students in more than 2 events
    const allParticipants = Object.values(eventRegistrations).flatMap(reg => 
      reg.participants.map(p => p.name.toLowerCase().trim())
    );
    const participantCounts = allParticipants.reduce((acc, name) => {
      acc[name] = (acc[name] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const duplicates = Object.entries(participantCounts).filter(([_, count]) => count > 2);
    if (duplicates.length > 0) {
      toast({
        title: "Validation Error",
        description: `Students cannot participate in more than 2 events: ${duplicates.map(([name]) => name).join(', ')}`,
        variant: "destructive"
      });
      return false;
    }

    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm() || !schoolData) return;

    setIsSubmitting(true);
    
    try {
      // Insert registration
      const { data: registration, error: regError } = await supabase
        .from('registrations')
        .insert({
          school_id: schoolData.schoolId,
          school_email: schoolEmail,
          representative_name: repName,
          representative_phone: repPhone,
          non_participants: nonParticipants,
          veg_coupons: vegCoupons,
          non_veg_coupons: nonVegCoupons
        })
        .select()
        .single();

      if (regError) throw regError;

      // Insert teachers
      const teacherInserts = teachers.map(teacher => ({
        registration_id: registration.id,
        name: teacher.name,
        phone: teacher.phone
      }));

      const { error: teacherError } = await supabase
        .from('teachers')
        .insert(teacherInserts);

      if (teacherError) throw teacherError;

      // Insert event registrations and participants
      for (const eventId of selectedEvents) {
        const eventReg = eventRegistrations[eventId];
        
        const { data: eventRegistration, error: eventRegError } = await supabase
          .from('event_registrations')
          .insert({
            registration_id: registration.id,
            event_id: eventId,
            leader_name: eventReg.leaderName,
            leader_phone: eventReg.leaderPhone,
            participant_count: eventReg.participants.length
          })
          .select()
          .single();

        if (eventRegError) throw eventRegError;

        // Insert participants
        const participantInserts = eventReg.participants.map(participant => ({
          event_registration_id: eventRegistration.id,
          name: participant.name,
          phone: participant.phone,
          is_leader: participant.name === eventReg.leaderName
        }));

        const { error: participantError } = await supabase
          .from('participants')
          .insert(participantInserts);

        if (participantError) throw participantError;
      }

      toast({
        title: "Success",
        description: "Registration submitted successfully!",
      });

      navigate('/success', { 
        state: { 
          registrationId: registration.id,
          schoolName: schoolData.schoolName 
        } 
      });

    } catch (error) {
      console.error('Registration error:', error);
      toast({
        title: "Error",
        description: "Failed to submit registration. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!schoolData) return null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/10 to-secondary/10 p-4">
      <div className="max-w-4xl mx-auto space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-center text-2xl">
              LaFEST 2K25 Registration
            </CardTitle>
            <p className="text-center text-lg text-muted-foreground">
              Welcome {schoolData.schoolName}!
            </p>
          </CardHeader>
        </Card>

        {/* School Contact Information */}
        <Card>
          <CardHeader>
            <CardTitle>School & Contact Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="schoolEmail">School Email *</Label>
                <Input
                  id="schoolEmail"
                  type="email"
                  value={schoolEmail}
                  onChange={(e) => setSchoolEmail(e.target.value)}
                  placeholder="school@example.com"
                />
              </div>
              <div>
                <Label htmlFor="repName">Representative Name *</Label>
                <Input
                  id="repName"
                  value={repName}
                  onChange={(e) => setRepName(e.target.value)}
                  placeholder="John Doe"
                />
              </div>
              <div>
                <Label htmlFor="repPhone">Representative Phone *</Label>
                <Input
                  id="repPhone"
                  value={repPhone}
                  onChange={(e) => setRepPhone(e.target.value)}
                  placeholder="+91 9876543210"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Events */}
        <Card>
          <CardHeader>
            <CardTitle>Events (Select at least 3)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {events.map(event => (
              <div key={event.id} className="border rounded-lg p-4">
                <div className="flex items-center space-x-2 mb-4">
                  <Checkbox
                    id={event.id}
                    checked={selectedEvents.includes(event.id)}
                    onCheckedChange={(checked) => handleEventSelection(event.id, checked as boolean)}
                  />
                  <Label htmlFor={event.id} className="text-lg font-semibold">
                    {event.name}
                  </Label>
                  <span className="text-sm text-muted-foreground">
                    ({event.min_participants}-{event.max_participants} participants)
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {event.notes}
                  </span>
                </div>

                {selectedEvents.includes(event.id) && (
                  <div className="space-y-4 ml-6">
                    {/* Participant count */}
                    {!event.exact_number && (
                      <div>
                        <Label>Number of Participants</Label>
                        <Input
                          type="number"
                          min={event.min_participants}
                          max={event.max_participants}
                          step={event.teams_of_two ? 2 : 1}
                          value={eventRegistrations[event.id]?.participants.length || 0}
                          onChange={(e) => updateParticipantCount(event.id, parseInt(e.target.value) || 0)}
                          className="w-32"
                        />
                      </div>
                    )}

                    {/* Event Leader */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label>Event Leader Name *</Label>
                        <Input
                          value={eventRegistrations[event.id]?.leaderName || ''}
                          onChange={(e) => updateEventLeader(event.id, 'leaderName', e.target.value)}
                          placeholder="Leader name"
                        />
                      </div>
                      <div>
                        <Label>Event Leader Phone *</Label>
                        <Input
                          value={eventRegistrations[event.id]?.leaderPhone || ''}
                          onChange={(e) => updateEventLeader(event.id, 'leaderPhone', e.target.value)}
                          placeholder="+91 9876543210"
                        />
                      </div>
                    </div>

                    {/* Participants */}
                    <div className="space-y-2">
                      <Label>Participants</Label>
                      {eventRegistrations[event.id]?.participants.map((participant, index) => (
                        <div key={index} className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          <Input
                            value={participant.name}
                            onChange={(e) => updateParticipant(event.id, index, 'name', e.target.value)}
                            placeholder={`Participant ${index + 1} name`}
                          />
                          <Input
                            value={participant.phone}
                            onChange={(e) => updateParticipant(event.id, index, 'phone', e.target.value)}
                            placeholder={`Participant ${index + 1} phone`}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Teachers */}
        <Card>
          <CardHeader>
            <CardTitle>Teachers (Exactly 3 Required)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {teachers.map((teacher, index) => (
                <div key={index} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label>Teacher {index + 1} Name *</Label>
                    <Input
                      value={teacher.name}
                      onChange={(e) => updateTeacher(index, 'name', e.target.value)}
                      placeholder={`Teacher ${index + 1} name`}
                    />
                  </div>
                  <div>
                    <Label>Teacher {index + 1} Phone *</Label>
                    <Input
                      value={teacher.phone}
                      onChange={(e) => updateTeacher(index, 'phone', e.target.value)}
                      placeholder={`Teacher ${index + 1} phone`}
                    />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Non-Participants & Food Coupons */}
        <Card>
          <CardHeader>
            <CardTitle>Additional Information</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="nonParticipants">Non-Participants (0-50)</Label>
                <Input
                  id="nonParticipants"
                  type="number"
                  min="0"
                  max="50"
                  value={nonParticipants}
                  onChange={(e) => setNonParticipants(parseInt(e.target.value) || 0)}
                />
              </div>
              <div>
                <Label htmlFor="vegCoupons">🥗 Veg Coupons</Label>
                <Input
                  id="vegCoupons"
                  type="number"
                  min="0"
                  value={vegCoupons}
                  onChange={(e) => setVegCoupons(parseInt(e.target.value) || 0)}
                />
              </div>
              <div>
                <Label htmlFor="nonVegCoupons">🍗 Non-Veg Coupons</Label>
                <Input
                  id="nonVegCoupons"
                  type="number"
                  min="0"
                  value={nonVegCoupons}
                  onChange={(e) => setNonVegCoupons(parseInt(e.target.value) || 0)}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Submit Button */}
        <div className="flex justify-center">
          <Button 
            onClick={handleSubmit}
            disabled={isSubmitting}
            size="lg"
            className="px-8"
          >
            {isSubmitting ? 'Submitting...' : 'Submit Registration'}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default Registration;