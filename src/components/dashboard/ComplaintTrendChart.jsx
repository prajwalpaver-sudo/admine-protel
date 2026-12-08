import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export default function ComplaintTrendChart({ data = [] }) {
  return (
    <div className="h-[260px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id="receivedFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="hsl(221 83% 53%)" stopOpacity={0.28} />
              <stop offset="100%" stopColor="hsl(221 83% 53%)" stopOpacity={0.02} />
            </linearGradient>
            <linearGradient id="resolvedFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="hsl(160 84% 39%)" stopOpacity={0.24} />
              <stop offset="100%" stopColor="hsl(160 84% 39%)" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="4 4" stroke="hsl(214 32% 91%)" vertical={false} />
          <XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#64748b" }} />
          <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#64748b" }} allowDecimals={false} />
          <Tooltip
            contentStyle={{
              borderRadius: 12,
              border: "1px solid hsl(214 32% 91%)",
              fontSize: 12,
              boxShadow: "0 8px 24px rgba(15,23,42,0.08)",
            }}
          />
          <Area
            type="monotone"
            dataKey="received"
            name="Received"
            stroke="hsl(221 83% 53%)"
            strokeWidth={2.4}
            fill="url(#receivedFill)"
          />
          <Area
            type="monotone"
            dataKey="resolved"
            name="Resolved"
            stroke="hsl(160 84% 39%)"
            strokeWidth={2.4}
            fill="url(#resolvedFill)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}