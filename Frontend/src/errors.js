export function getErrorMessage(err, fallback = "An error occurred.") {
  return (
    err?.response?.data?.message ||
    err?.response?.data?.error ||
    err?.message ||
    fallback
  );
}