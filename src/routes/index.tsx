import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/')({
  component: HelloPage,
});

function HelloPage() {
  return <h1 className="font-serif text-h1">Hello, Mainline</h1>;
}
