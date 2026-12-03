import ContactList from "../components/ContactList";

export default function Contacts() {
  return (
    <div className="contacts-container">
      <h1 style={{ textAlign: "center", marginBottom: "30px" }}>Trusted Contacts</h1>
      <ContactList />
    </div>
  );
}