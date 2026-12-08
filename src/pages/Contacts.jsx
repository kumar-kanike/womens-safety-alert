import AppLayout from "../components/AppLayout";
import ContactList from "../components/ContactList";

export default function Contacts() {
  return (
    <AppLayout title="Trusted Contacts" subtitle="People who are alerted when you press SOS" narrow>
      <ContactList />
    </AppLayout>
  );
}
