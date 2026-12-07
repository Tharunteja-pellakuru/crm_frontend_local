const INVOICE_PORTAL_LOGIN_URL = "https://anandpohankar.com/invoicing/psmpl/";

const INVOICE_CREDENTIALS = {
  txt_uname_email: "eparivartan@gmail.com",
  txt_password: "password",
  login: "Submit",
};

/**
 * Submits a hidden POST form with the hardcoded Invoice Portal credentials
 * in a new tab so the browser receives the PHP session cookie and lands
 * directly on the Invoice Dashboard.
 */
export const openInvoicePortal = () => {
  const form = document.createElement("form");
  form.method = "POST";
  form.action = INVOICE_PORTAL_LOGIN_URL;
  form.target = "_blank";

  Object.entries(INVOICE_CREDENTIALS).forEach(([name, value]) => {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = name;
    input.value = value;
    form.appendChild(input);
  });

  document.body.appendChild(form);
  form.submit();
  document.body.removeChild(form);
};
