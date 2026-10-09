import "../../css/clientPortalPages.css";

const ClientPageHeader = ({ label, title, description }) => {
  return (
    <div className="client-page-header">
      <span>{label}</span>
      <h1>{title}</h1>
      <p>{description}</p>
    </div>
  );
};

export default ClientPageHeader;