import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { loginUser } from "../store/usersSlice";
import { motion, AnimatePresence, useMotionValue, useTransform, useSpring } from "framer-motion";
import { gsap } from "gsap";
import styled from "styled-components";
import logo from "../assets/logo1.png";
import { Eye, EyeOff, LogIn, Lock, User } from "lucide-react";
import { companyConfig } from "../config/companyConfig";

// --- Styled Components (Premium Dark Emerald Theme) ---

const PageContainer = styled.div`
  min-height: 100vh;
  width: 100%;
  /* Deep Emerald Gradient */
  background: linear-gradient(135deg, #022c22 0%, #064e3b 100%);
  display: flex;
  justify-content: center;
  align-items: center;
  position: relative;
  overflow: hidden;
  perspective: 1000px; /* Essential for 3D tilt */
`;

const BackgroundShape = styled.div`
  position: absolute;
  border-radius: 50%;
  opacity: 0.4;
  filter: blur(80px);
  z-index: 0;
`;

const GlassCard = styled(motion.div)`
  display: flex;
  width: 90%;
  max-width: 1000px;
  min-height: 600px;
  /* Dark Glass */
  background: rgba(255, 255, 255, 0.05);
  backdrop-filter: blur(20px) saturate(180%);
  border: 1px solid rgba(52, 211, 153, 0.2); /* Emerald border */
  border-radius: 24px;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
  overflow: hidden;
  z-index: 10;
  flex-direction: column;
  transform-style: preserve-3d; /* Keeps children in 3D space */

  @media (min-width: 768px) {
    flex-direction: row;
  }
`;

const LeftSection = styled.div`
  flex: 1;
  /* Darker Green Gradient for Brand Section */
  background: linear-gradient(135deg, rgba(6, 95, 70, 0.5) 0%, rgba(16, 185, 129, 0.1) 100%);
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  padding: 40px;
  position: relative;
  overflow: hidden;
  border-right: 1px solid rgba(52, 211, 153, 0.1);
`;

const RightSection = styled.div`
  flex: 1;
  padding: 40px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  background: rgba(0, 0, 0, 0.2);
`;

const BrandTitle = styled(motion.h1)`
  font-size: 2.5rem;
  font-weight: 800;
  margin-top: 20px;
  text-align: center;
  /* Glowing Emerald Text */
  background: linear-gradient(90deg, #34d399, #a7f3d0);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  filter: drop-shadow(0 0 10px rgba(52, 211, 153, 0.3));
`;

const BrandSubtitle = styled(motion.p)`
  color: #d1fae5; /* Emerald 100 */
  text-align: center;
  margin-top: 10px;
  font-size: 1.1rem;
  font-weight: 400;
  opacity: 0.8;
`;

const FormTitle = styled(motion.h2)`
  font-size: 2rem;
  font-weight: 700;
  color: #ffffff;
  margin-bottom: 8px;
`;

const FormSubtitle = styled(motion.p)`
  color: #94a3b8; /* Slate 400 */
  margin-bottom: 32px;
`;

// --- Floating Label Input Components ---

const InputWrapper = styled(motion.div)`
  margin-bottom: 24px;
  position: relative;
  height: 56px; /* Fixed height for consistent layout */
`;

const StyledInput = styled.input`
  width: 100%;
  height: 100%;
  padding: 24px 16px 8px 48px; /* Adjusted padding for floating label */
  background: rgba(15, 23, 42, 0.6);
  border: 1px solid rgba(148, 163, 184, 0.2);
  border-radius: 12px;
  color: #f1f5f9;
  font-size: 1rem;
  transition: all 0.3s ease;
  outline: none;

  &:focus {
    border-color: #34d399;
    background: rgba(15, 23, 42, 0.8);
    box-shadow: 0 0 0 2px rgba(52, 211, 153, 0.2);
  }

  /* When input has content or is focused, move label */
  &:focus ~ label,
  &:not(:placeholder-shown) ~ label {
    top: 14px;
    font-size: 0.75rem;
    color: #34d399;
  }
`;

const FloatingLabel = styled.label`
  position: absolute;
  left: 48px; /* Align with text start */
  top: 50%;
  transform: translateY(-50%);
  color: #94a3b8;
  font-size: 1rem;
  pointer-events: none;
  transition: all 0.2s ease-out;
`;

const IconWrapper = styled.div`
  position: absolute;
  left: 16px;
  top: 50%;
  transform: translateY(-50%);
  color: #34d399;
  display: flex;
  align-items: center;
  pointer-events: none;
  z-index: 2;
`;

const TogglePassword = styled.button`
  position: absolute;
  right: 16px;
  top: 50%;
  transform: translateY(-50%);
  background: none;
  border: none;
  color: #94a3b8;
  cursor: pointer;
  display: flex;
  align-items: center;
  padding: 0;
  transition: color 0.2s;

  &:hover {
    color: #34d399;
  }
`;

const LoginButton = styled(motion.button)`
  width: 100%;
  padding: 14px;
  background: linear-gradient(135deg, #10b981 0%, #059669 100%);
  color: white;
  border: none;
  border-radius: 12px;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 4px 12px rgba(16, 185, 129, 0.3);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;

  &:disabled {
    opacity: 0.7;
    cursor: not-allowed;
  }

  &:hover {
    box-shadow: 0 6px 16px rgba(16, 185, 129, 0.5);
  }
`;

const ErrorMessage = styled(motion.div)`
  background: rgba(239, 68, 68, 0.1);
  border: 1px solid rgba(239, 68, 68, 0.2);
  color: #f87171;
  padding: 12px;
  border-radius: 8px;
  margin-bottom: 24px;
  font-size: 0.9rem;
  display: flex;
  align-items: center;
  justify-content: center;
`;

// --- Main Component ---

export default function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState("");

  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { loading, loginError } = useSelector((state) => state.users);

  // Refs for GSAP
  const shape1Ref = useRef(null);
  const shape2Ref = useRef(null);
  const shape3Ref = useRef(null);

  // 3D Tilt Logic
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  // Smooth spring animation for tilt
  const rotateX = useSpring(useTransform(y, [-300, 300], [5, -5]), { stiffness: 150, damping: 20 });
  const rotateY = useSpring(useTransform(x, [-500, 500], [-5, 5]), { stiffness: 150, damping: 20 });

  function handleMouseMove(event) {
    const rect = event.currentTarget.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    x.set(event.clientX - centerX);
    y.set(event.clientY - centerY);
  }

  function handleMouseLeave() {
    x.set(0);
    y.set(0);
  }

  // GSAP Background Animation
  useEffect(() => {
    if (!shape1Ref.current || !shape2Ref.current || !shape3Ref.current) return;

    const shapes = [shape1Ref.current, shape2Ref.current, shape3Ref.current];

    // Create random floating movement
    const ctx = gsap.context(() => {
      shapes.forEach((shape, i) => {
        gsap.to(shape, {
          x: "random(-50, 50)",
          y: "random(-50, 50)",
          rotation: "random(-20, 20)",
          scale: "random(0.9, 1.1)",
          duration: "random(4, 6)",
          ease: "sine.inOut",
          repeat: -1,
          yoyo: true,
          delay: i * 0.5,
        });
      });
    });

    return () => ctx.revert();
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLocalError("");

    if (!username.trim() || !password.trim()) {
      setLocalError("Please enter both username and password");
      return;
    }

    try {
      const resultAction = await dispatch(loginUser({ username, password }));

      if (loginUser.fulfilled.match(resultAction)) {
        const user = resultAction.payload;

        const userGroup = user.userGroup?.toLowerCase().trim();
        console.log("Login successful. User Group:", userGroup);

        if (userGroup === "user") {
          navigate("/call");
        } else if (userGroup === "bdm") {
          navigate("/bdm");
        } else if (userGroup === "customer-support" || userGroup === "tech-team" || userGroup === "tech team") {
          navigate("/leads");
        } else if (userGroup === "admin" || userGroup === "teamleader" || userGroup === "team leader") {
          navigate("/index");
        } else {
          navigate("/index");
        }
      }
    } catch (err) {
      console.error("Login error:", err);
      setLocalError("An unexpected error occurred.");
    }
  };

  return (
    <PageContainer onMouseMove={handleMouseMove} onMouseLeave={handleMouseLeave}>
      {/* GSAP Shapes */}
      <BackgroundShape
        ref={shape1Ref}
        style={{ width: '500px', height: '500px', background: '#059669', top: '-10%', left: '-10%' }}
      />
      <BackgroundShape
        ref={shape2Ref}
        style={{ width: '400px', height: '400px', background: '#10b981', bottom: '-10%', right: '-5%' }}
      />
      <BackgroundShape
        ref={shape3Ref}
        style={{ width: '300px', height: '300px', background: '#0d9488', top: '40%', left: '60%' }}
      />

      <GlassCard
        style={{ rotateX, rotateY }}
        initial={{ opacity: 0, y: 50 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
      >
        {/* Left Section - Branding */}
        <LeftSection>
          <motion.img
            src={logo}
            alt="Logo"
            style={{ width: '120px', marginBottom: '20px', filter: 'drop-shadow(0 0 20px rgba(52, 211, 153, 0.4))' }}
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 260, damping: 20, delay: 0.3 }}
          />
          <BrandTitle
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
          >
            {companyConfig.name}
          </BrandTitle>
          <BrandSubtitle
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.7 }}
          >
            Manage your leads effectively
          </BrandSubtitle>
        </LeftSection>

        {/* Right Section - Form */}
        <RightSection>
          <div style={{ maxWidth: '400px', width: '100%', margin: '0 auto' }}>
            <FormTitle
              initial={{ x: 20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ delay: 0.4 }}
            >
              Welcome Back
            </FormTitle>
            <FormSubtitle
              initial={{ x: 20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ delay: 0.5 }}
            >
              Please enter your details to sign in
            </FormSubtitle>

            <form onSubmit={handleLogin}>
              <InputWrapper
                initial={{ x: 20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ delay: 0.6 }}
              >
                <IconWrapper>
                  <User size={20} />
                </IconWrapper>
                <StyledInput
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder=" " /* Empty placeholder required for CSS trick */
                  autoComplete="username"
                  required
                />
                <FloatingLabel>Username</FloatingLabel>
              </InputWrapper>

              <InputWrapper
                initial={{ x: 20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ delay: 0.7 }}
              >
                <IconWrapper>
                  <Lock size={20} />
                </IconWrapper>
                <StyledInput
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  type={showPassword ? "text" : "password"}
                  placeholder=" " /* Empty placeholder required for CSS trick */
                  autoComplete="current-password"
                  required
                />
                <FloatingLabel>Password</FloatingLabel>
                <TogglePassword
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  title={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </TogglePassword>
              </InputWrapper>

              <AnimatePresence>
                {(localError || loginError) && (
                  <ErrorMessage
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                  >
                    {localError || loginError}
                  </ErrorMessage>
                )}
              </AnimatePresence>

              <LoginButton
                type="submit"
                disabled={loading}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.8 }}
              >
                {loading ? (
                  "Logging in..."
                ) : (
                  <>
                    <LogIn size={20} />
                    Sign In
                  </>
                )}
              </LoginButton>
            </form>
          </div>
        </RightSection>
      </GlassCard>
    </PageContainer>
  );
}