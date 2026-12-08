import { useEffect, useRef, useState } from "react";

// Small data-loading helper for the admin portal pages: keeps loading, error
// and empty states explicit and gives every screen a reload() function.
export default function useServerData(fn, args = {}, deps = []) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [tick, setTick] = useState(0);
  const argsRef = useRef(args);
  argsRef.current = args;
  const key = JSON.stringify(deps);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    fn({ data: argsRef.current })
      .then((result) => {
        if (!active) return;
        setData(result);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err?.message || "Unable to load this data.");
        setLoading(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, tick]);

  return { data, loading, error, reload: () => setTick((value) => value + 1) };
}