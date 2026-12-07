import * as React from "react";
import { Calendar } from "@/components/ui/calendar";

function Single() {
  const [date, setDate] = React.useState<Date | undefined>(new Date(2026, 11, 7));
  return <Calendar mode="single" selected={date} onSelect={setDate} defaultMonth={new Date(2026, 11, 1)} />;
}

export default { title: "Forms/Calendar", component: Calendar };

export const Default = { render: () => <Single /> };
