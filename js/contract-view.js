export function contractIdFromLocation(pathname, search) {
  const fromQuery = new URLSearchParams(search).get("id");
  if (fromQuery && fromQuery.trim()) {
    return fromQuery.trim();
  }
  const match = /\/contracts\/ver\/([^/]+)\/?$/.exec(pathname);
  if (!match) {
    return null;
  }
  try {
    return decodeURIComponent(match[1]).trim() || null;
  } catch {
    return null;
  }
}

export function contractView(contract) {
  return {
    title: `Contrato #${contract.contract_number}`,
    contractType: String(contract.contract_type),
    planName: contract.plan_name,
    costLabel: `COSTO: € ${Number(contract.cost).toFixed(2)}`,
    benefitsTitle: `${contract.plan_name} $${Number(contract.cost)}`,
    pdfPath: contract.pdf_path,
    pdfDownloadName: contract.pdf_download_name,
    inputs: {
      vehicle_type: contract.vehicle_type,
      vehicle_color: contract.vehicle_color,
      vehicleSits: String(contract.vehicle_seats),
      vehicle_bodywork_serial: contract.vehicle_bodywork_serial,
      vehicleClass: contract.vehicle_class,
      vehicle_motor_serial: contract.vehicle_motor_serial,
      vehicle_number: contract.vehicle_plate,
      vehicle_brand: contract.vehicle_brand,
      vehicle_model: contract.vehicle_model,
      vehicle_year: String(contract.vehicle_year),
    },
  };
}
