export function getErrorMessage(err, fallback = "Ndodhi një gabim!") {
  return (
    err?.response?.data?.message ||
    err?.response?.data?.error ||
    err?.message ||
    fallback
  );
}