// Dynamic dependencies must remain visible to the verification planner.
const stories = import.meta.glob("../components/ui/*.stories.tsx");
export default { title: "Tests/Dynamic" };
export const Count = { render: () => <output>{Object.keys(stories).length}</output> };
