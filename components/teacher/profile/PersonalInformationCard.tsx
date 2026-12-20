"use client";

interface PersonalInformationCardProps {
  fullName: string;
  phone: string;
  email: string;
  address: string;
}

export default function PersonalInformationCard({
  fullName,
  phone,
  email,
  address,
}: PersonalInformationCardProps) {
  return (
    <section className="rounded-xl border border-border bg-surface p-4 shadow-sm">
      <h2 className="text-base font-bold">Personal Information</h2>

      <div className="mt-4 space-y-4">
        <div>
          <p className="text-xs text-text-muted">Full Name</p>
          <p className="mt-1 text-sm font-medium">{fullName}</p>
        </div>

        {/* <div>
          <div className="flex items-center gap-2">
            <p className="text-xs text-text-muted">Phone / WhatsApp</p>
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
              Verified
            </span>
          </div>
          <p className="mt-1 text-sm font-medium">{phone}</p>
        </div> */}

        <div>
          <p className="text-xs text-text-muted">Email Address</p>
          <p className="mt-1 break-all text-sm font-medium">{email}</p>
        </div>

        <div>
          <p className="text-xs text-text-muted">Madrasa</p>
          <p className="mt-1 text-sm font-medium">{address}</p>
        </div>
      </div>
    </section>
  );
}
