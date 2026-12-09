// Aparência única dos avisos (react-hot-toast)
const base = { background: "#171a14", color: "#f4f6f0", borderRadius: "999px", padding: "10px 18px" };

export const toastStyles = {
  error: { ...base, boxShadow: "inset 0 0 0 1px #ff8a75" },
  success: { ...base, boxShadow: "inset 0 0 0 1px #b8f23c" },
  info: { ...base, boxShadow: "inset 0 0 0 1px #8ecbff" },
};
