import { BrandMark } from "@/components/BrandMark";
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuthStore } from "@/store/authStore";
import { authApi, ApiError } from "@/lib/api";
import { toast } from "sonner";
import { motion } from "framer-motion";
import type { Variants } from "framer-motion";
import { Eye, EyeOff, ArrowLeft } from "lucide-react";

// ─── Spring Configs ────────────────────────────────────────────────────────────
const SPRING_SMOOTH = { type: "spring" as const, stiffness: 300, damping: 30 };
const SPRING_BOUNCY = { type: "spring" as const, stiffness: 400, damping: 25 };
const SPRING_GENTLE = { type: "spring" as const, stiffness: 200, damping: 28 };

// ─── Animation Variants ────────────────────────────────────────────────────────
const navbarVariants: Variants = {
  hidden: { y: -20, opacity: 0 },
  visible: { y: 0, opacity: 1, transition: { ...SPRING_SMOOTH, delay: 0.05 } },
};
const pageVariants: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.1, delayChildren: 0.15 } },
};
const logoVariants: Variants = {
  hidden: { y: 24, opacity: 0 },
  visible: { y: 0, opacity: 1, transition: SPRING_SMOOTH },
};
const headingVariants: Variants = {
  hidden: { y: 20, opacity: 0 },
  visible: { y: 0, opacity: 1, transition: SPRING_SMOOTH },
};
const subtitleVariants: Variants = {
  hidden: { y: 16, opacity: 0 },
  visible: { y: 0, opacity: 1, transition: { ...SPRING_GENTLE, delay: 0.05 } },
};
const cardVariants: Variants = {
  hidden: { scale: 0.95, opacity: 0, y: 12 },
  visible: { scale: 1, opacity: 1, y: 0, transition: { ...SPRING_SMOOTH, delay: 0.05 } },
};
const formContainerVariants: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08, delayChildren: 0.1 } },
};
const fieldVariants: Variants = {
  hidden: { y: 10, opacity: 0 },
  visible: { y: 0, opacity: 1, transition: SPRING_BOUNCY },
};

export default function FacultyLogin() {
  const navigate = useNavigate();
  const { login } = useAuthStore();
  const [facultyEmail, setFacultyEmail] = useState("");
  const [facultyPassword, setFacultyPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [isLoading, setIsLoading] = useState(false);

  const validate = () => {
    const newErrors: { email?: string; password?: string } = {};
    if (!facultyEmail) newErrors.email = "Email is required.";
    else if (!/\S+@\S+\.\S+/.test(facultyEmail)) newErrors.email = "Enter a valid email address.";
    if (!facultyPassword) newErrors.password = "Password is required.";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleFacultyLogin = async (e?: React.FormEvent | React.MouseEvent | React.KeyboardEvent) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!validate()) return;
    
    setIsLoading(true);
    try {
      const session = await authApi.login(facultyEmail, facultyPassword);
      if (session.role !== "FACULTY") {
        setErrors({ email: " ", password: "This account is not a faculty account." });
        toast.error("Not a faculty account.");
        return;
      }
      login(session);
      toast.success("Welcome back, Faculty Member!");
      navigate("/faculty/dashboard");
    } catch (err) {
      const msg = err instanceof ApiError && err.status !== 401 ? err.message : "Invalid credentials. Please try again.";
      setErrors({ email: " ", password: msg });
      toast.error(err instanceof TypeError ? "Cannot reach the server. Is the API running?" : msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = () => {
    toast.info("Password resets are handled by your college administrator. Please ask them to reset it for you.");
  };

  return (
    <div className="min-h-screen flex flex-col bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/10 via-background to-background">
      {/* Top Navigation Bar */}
      <motion.div 
        variants={navbarVariants}
        initial="hidden"
        animate="visible"
        className="px-6 py-3 border-b bg-card flex items-center justify-between"
      >
        <Link to="/" className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded">
          <ArrowLeft size={16} />
          Back to Home
        </Link>
        <Link to="/login/admin" className="text-sm text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded">
          Sign in as Admin instead →
        </Link>
      </motion.div>

      <motion.main 
        variants={pageVariants}
        initial="hidden"
        animate="visible"
        className="flex-1 flex flex-col items-center justify-center p-4 overflow-y-auto"
      >
        <div className="w-full max-w-md py-4">
          <div className="flex flex-col items-center mb-6">
            <motion.div variants={logoVariants} className="block">
              <BrandMark className="h-10 w-10" />
            </motion.div>
            <motion.h1 variants={headingVariants} className="text-3xl font-bold tracking-tight text-primary">CampusHub</motion.h1>
            <motion.p variants={subtitleVariants} className="text-muted-foreground mt-1">Sign in to your faculty account</motion.p>
          </div>

          <motion.div variants={cardVariants}>
            <Card className="border shadow-lg">
              <CardHeader>
                <CardTitle>Faculty Portal</CardTitle>
                <CardDescription>
                  Access your society dashboard to manage quarterly activities.
                </CardDescription>
              </CardHeader>
              <motion.form 
                variants={formContainerVariants}
                initial="hidden"
                animate="visible"
                onSubmit={handleFacultyLogin} 
                noValidate
              >
                <CardContent className="space-y-4">
                  {/* Email */}
                  <motion.div variants={fieldVariants} className="space-y-1">
                    <Label htmlFor="faculty-email">Email Address <span className="text-destructive">*</span></Label>
                    <Input
                      id="faculty-email"
                      type="email"
                      placeholder="faculty.csc@campushub.local"
                      value={facultyEmail}
                      onChange={(e) => { setFacultyEmail(e.target.value); setErrors(p => ({...p, email: undefined})); }}
                      autoComplete="email"
                      aria-describedby={errors.email ? "faculty-email-error" : undefined}
                      className={errors.email && errors.email !== " " ? "border-destructive focus-visible:ring-destructive" : ""}
                      required
                    />
                    {errors.email && errors.email !== " " && (
                      <p id="faculty-email-error" className="text-xs text-destructive mt-1">{errors.email}</p>
                    )}
                  </motion.div>

                  {/* Password */}
                  <motion.div variants={fieldVariants} className="space-y-1">
                    <Label htmlFor="faculty-password">Password <span className="text-destructive">*</span></Label>
                    <div className="relative">
                      <Input
                        id="faculty-password"
                        type={showPassword ? "text" : "password"}
                        placeholder="••••••••"
                        value={facultyPassword}
                        onChange={(e) => { setFacultyPassword(e.target.value); setErrors(p => ({...p, password: undefined})); }}
                        autoComplete="current-password"
                        aria-describedby={errors.password ? "faculty-password-error" : undefined}
                        className={`pr-10 ${errors.password ? "border-destructive focus-visible:ring-destructive" : ""}`}
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
                        tabIndex={-1}
                      >
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                    {errors.password && (
                      <p id="faculty-password-error" className="text-xs text-destructive mt-1">{errors.password}</p>
                    )}
                    <div className="text-right mt-1">
                      <button type="button" onClick={handleForgotPassword} className="text-xs text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded">
                        Forgot password?
                      </button>
                    </div>
                  </motion.div>
                </CardContent>
                <CardFooter>
                  <motion.div variants={fieldVariants} className="w-full">
                    <Button type="submit" className="w-full" disabled={isLoading}>
                      {isLoading ? "Signing in..." : "Sign in as Faculty"}
                    </Button>
                  </motion.div>
                </CardFooter>
              {import.meta.env.DEV && (
                <p className="mx-6 mb-6 mt-2 rounded-md border border-dashed bg-muted/40 px-3 py-2 text-center text-xs text-muted-foreground">
                  Demo account: <code className="font-mono">faculty.csc@campushub.local</code> / <code className="font-mono">Faculty@12345</code>
                </p>
              )}
              </motion.form>
            </Card>
          </motion.div>
        </div>
      </motion.main>
    </div>
  );
}
