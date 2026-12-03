import { useMemo } from "react";
import { useInventory, useMenus, useOrders, useStored } from "./data";
import { stockOutlook } from "./forecast";
import { KEYS } from "./storage";
import { isPickupActive, PICKUP_STATUSES } from "./circularRecovery";

/** Outlook stok bersama (dipakai banyak halaman). */
export function useOutlook() {
  const inventory = useInventory();
  const menus = useMenus();
  const orders = useOrders();
  return useMemo(() => stockOutlook(inventory, menus, orders), [inventory, menus, orders]);
}

/** Notifikasi turunan data nyata: stok kritis, kedaluwarsa, penjemputan aktif. */
export function useAlerts() {
  const outlook = useOutlook();
  const pickups = useStored(KEYS.CR_PICKUPS, []);
  return useMemo(() => {
    const out = [];
    for (const i of outlook.items) {
      if (i.status === "habis") out.push({ id: `h-${i.id}`, tone: "danger", title: `${i.name} habis`, text: "Menu yang memakai bahan ini dinonaktifkan di kasir.", to: "/app/stok" });
      else if (i.status === "kritis") out.push({ id: `k-${i.id}`, tone: "danger", title: `${i.name} hampir habis`, text: `Cukup untuk sekitar ${i.cover < 1 ? "kurang dari sehari" : `${Math.floor(i.cover)} hari`}.`, to: "/app/stok?filter=belanja" });
    }
    for (const i of outlook.items) {
      if (i.surplus > 0 && i.toExpiry !== null && i.toExpiry <= 2)
        out.push({ id: `e-${i.id}`, tone: "warn", title: `${i.name} kedaluwarsa ${i.toExpiry <= 0 ? "hari ini" : i.toExpiry === 1 ? "besok" : "lusa"}`, text: `${i.surplus} ${i.unit} berisiko tidak terpakai.`, to: "/app/menu?tab=ai" });
    }
    for (const p of pickups.filter(isPickupActive)) {
      out.push({ id: `p-${p.id}`, tone: "info", title: `Penjemputan ${p.partnerName}`, text: `${PICKUP_STATUSES[p.status]?.label} · ${p.date}`, to: "/app/sirkular/jadwal" });
    }
    return out;
  }, [outlook, pickups]);
}
