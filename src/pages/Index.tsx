import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

const Index = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [schoolId, setSchoolId] = useState('');
  const [password, setPassword] = useState('');
  const [showPasswordField, setShowPasswordField] = useState(false);

  const handleSchoolIdSubmit = async () => {
    if (!schoolId.trim()) {
      toast({
        title: "Error",
        description: "Please enter a School ID",
        variant: "destructive"
      });
      return;
    }

    if (schoolId === 'aaryanautism') {
      setShowPasswordField(true);
      return;
    }

    const { data, error } = await supabase
      .from('schools')
      .select('*')
      .eq('id', schoolId)
      .single();

    if (error || !data) {
      toast({
        title: "Invalid School ID",
        description: "Please check your School ID and try again",
        variant: "destructive"
      });
      return;
    }

    navigate('/registration', {
      state: { schoolId: data.id, schoolName: data.name }
    });
  };

  const handleAdminLogin = () => {
    if (password === '#aaryanlovesamithbuggingthecode') {
      navigate('/admin');
    } else {
      toast({
        title: "Invalid Password",
        description: "Incorrect password for admin access",
        variant: "destructive"
      });
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/20 to-secondary/20 p-4">
      <div className="max-w-md w-full space-y-6">
        <Card>
          <CardHeader className="text-center">
            <CardTitle className="text-3xl font-bold">LaFEST 2K25</CardTitle>
            <p className="text-muted-foreground">School Registration Portal</p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="schoolId">School ID</Label>
              <Input
                id="schoolId"
                value={schoolId}
                onChange={(e) => setSchoolId(e.target.value)}
                placeholder="Enter your School ID (e.g., TESTID)"
                onKeyPress={(e) => e.key === 'Enter' && !showPasswordField && handleSchoolIdSubmit()}
              />
            </div>
            
            {showPasswordField && (
              <div>
                <Label htmlFor="password">Admin Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter admin password"
                  onKeyPress={(e) => e.key === 'Enter' && handleAdminLogin()}
                />
              </div>
            )}

            <Button 
              onClick={showPasswordField ? handleAdminLogin : handleSchoolIdSubmit}
              className="w-full"
            >
              {showPasswordField ? 'Login as Admin' : 'Continue'}
            </Button>

            {showPasswordField && (
              <Button 
                variant="outline"
                onClick={() => {
                  setShowPasswordField(false);
                  setPassword('');
                }}
                className="w-full"
              >
                Back
              </Button>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Index;
