/* ===================== IRL SEED (3/4): appointments, sponsorship, sandbox payments, messages, tickets, logs =====================
   Sample data for the static demo build. Appointments exist only with the demo organizations — never with the public
   listings. Payments are sandbox simulations and carry sandbox:true. */
(() => {
  const O = SEED.O;
  SEED.add((d, X) => {
    const { U, at, day, pad } = X;
    const ago = (n) => at(Math.abs(n)); // history entries use negative day counts for past events
    const APPT = (n, o) => Object.assign({
      id: `APT-2026-${pad(n)}`, userId: U.INNOV.id, innovatorName: U.INNOV.name, contactEmail: U.INNOV.email, contactPhone: U.INNOV.phone, documents: [], alternativeDates: [], history: [],
      reviewNote: '', confirmedDate: null, confirmedTime: null, onlineLink: '', reminderSent: false, followUp: null, slotId: null, mode: 'online', meetingLink: '', location: '', demo: true, createdAt: ago(30), updatedAt: ago(1),
    }, o);
    const H = (days, by, from, to, note) => ({ at: ago(days), by, from, to, note });
    const A = [
      APPT(1, { innovatorName: U.INNOV.name, contactEmail: U.INNOV.email, contactPhone: U.INNOV.phone, userId: U.INNOV.id, projectName: 'Low-cost water-level sensors for flood-prone roads', projectId: 'PRJ-2026-0011',
        problemSolved: 'Low-lying roads go under water after an hour of rain and drivers cannot tell which road is passable.',
        innovationDescription: 'Ultrasonic level sensors on five stretches report depth to a ward map and send SMS alerts when a road becomes risky.',
        targetOrganizationId: O.WATER, department: 'Operations and drainage', representative: '', purpose: 'Technical discussion', preferredDate: day(3), preferredTime: '11:00', meetingType: 'Online', mode: 'online', meetingLink: '', alternativeDates: [day(4), day(6)],
        message: 'We would like to discuss a pilot on three roads in the utility service area and what data the operations team needs.',
        presentation: '1. Why flooding on low-lying roads matters 2. The sensor and its cost 3. One monsoon of operation in Guwahati 4. Proposed pilot 5. What we need from the utility',
        status: 'Scheduled', confirmedDate: day(3), confirmedTime: '11:00', onlineLink: 'https://meet.example.invalid/irl-demo-session', slotId: 'SLOT-2026-0001', reminderSent: true,
        history: [H(14, U.INNOV.id, null, 'Draft', 'Request saved as a draft'), H(13, U.INNOV.id, 'Draft', 'Submitted', 'Request submitted'), H(11, U.ORG.id, 'Submitted', 'Under Review', 'Under review by the utility'), H(9, U.ORG.id, 'Under Review', 'Confirmed', 'Confirmed for a video call; slot reserved'), H(8, U.ORG.id, 'Confirmed', 'Scheduled', 'Scheduled; meeting link issued'), H(1, U.ORG.id, 'Scheduled', 'Scheduled', 'Reminder sent')] }),
      APPT(2, { userId: U.INNOV2.id, innovatorName: U.INNOV2.name, contactEmail: U.INNOV2.email, contactPhone: U.INNOV2.phone, projectName: 'Community solar micro-grid with battery swapping for irrigation pumps', projectId: 'PRJ-2026-0002',
        problemSolved: 'Farmers irrigate with diesel pumps because grid power arrives only in the evening.',
        innovationDescription: 'A community solar plant charges portable battery packs that farmers book with a prepaid card.',
        targetOrganizationId: O.ENERGY, department: 'Prototype funding programme', representative: 'Programme officer (demo)', purpose: 'Funding discussion', preferredDate: day(-22), preferredTime: '15:00', meetingType: 'Offline', mode: 'offline', location: 'Demo Clean Energy Foundation office, Ahmedabad (sample address)',
        message: 'We would like to present the bench unit and discuss the prototype funding call.',
        presentation: '1. Problem 2. The shared solar model 3. Bench results 4. What the grant would fund 5. Milestones',
        status: 'Follow-up', confirmedDate: day(-22), confirmedTime: '15:30', reminderSent: true,
        followUp: { at: ago(-20), by: U.INNOV2.id, note: 'Thank you for the meeting. Sizing sheet and test results shared as requested; application submitted.' },
        history: [H(-30, U.INNOV2.id, null, 'Draft', 'Request saved as a draft'), H(-28, U.INNOV2.id, 'Draft', 'Submitted', 'Request submitted'), H(-26, U.SPONSOR.id, 'Submitted', 'Under Review', 'Under review'), H(-24, U.SPONSOR.id, 'Under Review', 'Rescheduled', 'Programme officer travelling; moved by two days'), H(-23, U.SPONSOR.id, 'Rescheduled', 'Scheduled', 'Scheduled for the new date'), H(-22, U.SPONSOR.id, 'Scheduled', 'Completed', 'Meeting held at the office'), H(-20, U.INNOV2.id, 'Completed', 'Follow-up', 'Follow-up sent with documents')] }),
      APPT(3, { userId: U.RESEARCH.id, innovatorName: U.RESEARCH.name, contactEmail: U.RESEARCH.email, contactPhone: U.RESEARCH.phone, projectName: 'Millet self-help group market catalogue (offline PWA)', projectId: 'PRJ-2026-0008',
        problemSolved: "Millet self-help groups sell raw grain at the price a trader names.",
        innovationDescription: 'An offline catalogue in Odia lets institutional buyers order from groups; orders are aggregated per block.',
        targetOrganizationId: O.SKILL, department: 'Innovation cell', purpose: 'Project presentation', preferredDate: day(10), preferredTime: '10:30', meetingType: 'Online', alternativeDates: [day(11)],
        message: 'We would like to present the catalogue to the student incubation cohort.', presentation: '1. Problem 2. Catalogue 3. Season one results 4. Student projects that could extend it',
        status: 'Under Review', history: [H(-6, U.RESEARCH.id, null, 'Draft', 'Draft saved'), H(-5, U.RESEARCH.id, 'Draft', 'Submitted', 'Submitted'), H(-3, U.RESEARCH.id, 'Submitted', 'Under Review', 'Taken up by the innovation cell')] }),
      APPT(4, { projectName: 'Nitrate quick-test kit with a colour reader and SMS alerts', projectId: 'PRJ-2026-0001',
        problemSolved: 'Borewell water in the Bathinda belt carries high nitrate; tests are slow and plants are down.',
        innovationDescription: 'A handheld reader grades a nitrate strip in one minute and sends the result to a shared map.',
        targetOrganizationId: O.WATER, department: 'Water quality', purpose: 'Technical discussion', preferredDate: day(12), preferredTime: '16:00', meetingType: 'Online',
        message: 'We would like to discuss a field trial with the utility water quality team.', presentation: '1. Problem 2. Reader design 3. Comparison results 4. Field trial plan',
        status: 'More Information Required', reviewNote: 'Please share the calibration sheet and the comparison table before the meeting can be scheduled.',
        history: [H(-9, U.INNOV.id, null, 'Draft', 'Draft saved'), H(-8, U.INNOV.id, 'Draft', 'Submitted', 'Submitted'), H(-6, U.ORG.id, 'Submitted', 'Under Review', 'Under review'), H(-2, U.ORG.id, 'Under Review', 'More Information Required', 'Please share the calibration sheet and the comparison table before the meeting can be scheduled.')] }),
      APPT(5, { userId: U.INNOV2.id, innovatorName: U.INNOV2.name, contactEmail: U.INNOV2.email, contactPhone: U.INNOV2.phone, projectName: 'Evaporative-cooled tomato collection room', projectId: 'PRJ-2026-0010',
        problemSolved: 'Tomatoes glut in the same week; no pre-cooling exists near the field.',
        innovationDescription: 'A wet-wall cool room holds two tonnes for 48 hours during a glut.',
        targetOrganizationId: O.ENERGY, department: 'Prototype funding programme', purpose: 'Project presentation', preferredDate: day(-40), preferredTime: '14:00', meetingType: 'Online',
        message: 'Would the equipment support line fit a cool room at a haat?', presentation: '1. Problem 2. Design 3. Test room data 4. Costs',
        status: 'Closed', confirmedDate: day(-40), confirmedTime: '14:00', followUp: { at: ago(-38), by: U.INNOV2.id, note: 'Notes shared; a revision of the project will follow.' },
        history: [H(-48, U.INNOV2.id, null, 'Draft', 'Draft'), H(-47, U.INNOV2.id, 'Draft', 'Submitted', 'Submitted'), H(-44, U.SPONSOR.id, 'Submitted', 'Under Review', 'Under review'), H(-43, U.SPONSOR.id, 'Under Review', 'Confirmed', 'Confirmed'), H(-42, U.SPONSOR.id, 'Confirmed', 'Scheduled', 'Scheduled'), H(-40, U.SPONSOR.id, 'Scheduled', 'Completed', 'Meeting held'), H(-38, U.INNOV2.id, 'Completed', 'Follow-up', 'Follow-up sent'), H(-35, U.SPONSOR.id, 'Follow-up', 'Closed', 'Closed after follow-up')] }),
      APPT(6, { userId: U.RESEARCH.id, innovatorName: U.RESEARCH.name, contactEmail: U.RESEARCH.email, contactPhone: U.RESEARCH.phone, projectName: 'Vernacular literacy kiosk with read-aloud stories', projectId: 'PRJ-2026-0012',
        problemSolved: 'Students read below grade level and have no reading material in the local idiom.',
        innovationDescription: 'An offline tablet application plays graded stories read aloud in Hindi.',
        targetOrganizationId: O.SKILL, department: 'Education technology lab', purpose: 'Project presentation', preferredDate: day(14), preferredTime: '11:30', meetingType: 'Offline', mode: 'offline', location: 'Sample State Skill University campus (sample)',
        message: 'We would like student interns to help write the graded stories.', presentation: '1. Problem 2. Application 3. What students could do',
        status: 'Submitted', history: [H(-1, U.RESEARCH.id, null, 'Draft', 'Draft saved'), H(-1, U.RESEARCH.id, 'Draft', 'Submitted', 'Submitted')] }),
      APPT(7, { userId: U.INNOV2.id, innovatorName: U.INNOV2.name, contactEmail: U.INNOV2.email, contactPhone: U.INNOV2.phone, projectName: 'Solar cold-chain trailer for fish landing sites', projectId: 'PRJ-2026-0013',
        problemSolved: 'Fish landed at Malpe are handled on the sand and warm up before they reach inland markets.',
        innovationDescription: 'A solar cold trailer parks at the landing site during auction hours.',
        targetOrganizationId: O.WATER, department: 'Operations', purpose: 'Other', preferredDate: day(2), preferredTime: '10:00', meetingType: 'Online',
        message: 'Could the utility share its cold-chain contacts?', presentation: '1. Problem 2. Trailer 3. Results',
        status: 'Rejected', reviewNote: 'A drinking water utility does not work on fish cold chains; the request is outside our scope. Try the fisheries agencies listed in the directory.',
        history: [H(-15, U.INNOV2.id, null, 'Draft', 'Draft'), H(-14, U.INNOV2.id, 'Draft', 'Submitted', 'Submitted'), H(-12, U.ORG.id, 'Submitted', 'Under Review', 'Under review'), H(-10, U.ORG.id, 'Under Review', 'Rejected', 'A drinking water utility does not work on fish cold chains; the request is outside our scope. Try the fisheries agencies listed in the directory.')] }),
      APPT(8, { projectName: 'Forest-edge elephant alert relay with village loudspeakers', projectId: 'PRJ-2026-0005',
        problemSolved: 'Herds raid crops near Heggadde at night; warnings reach distant hamlets late.',
        innovationDescription: 'Sensor posts trigger recorded alerts on solar loudspeakers and send SMS to volunteers.',
        targetOrganizationId: O.SKILL, department: 'Community innovation', purpose: 'Technical discussion', preferredDate: day(2), preferredTime: '09:30', meetingType: 'Online', alternativeDates: [day(9)],
        message: 'A discussion on community maintenance of the relay.', presentation: '1. Problem 2. Relay design 3. Results 4. Maintenance model',
        status: 'Rescheduled', confirmedDate: day(9), confirmedTime: '10:00', reviewNote: 'Moved to the following week at the request of the coordinator.',
        history: [H(-20, U.INNOV.id, null, 'Draft', 'Draft'), H(-19, U.INNOV.id, 'Draft', 'Submitted', 'Submitted'), H(-17, U.RESEARCH.id, 'Submitted', 'Under Review', 'Under review'), H(-15, U.RESEARCH.id, 'Under Review', 'Confirmed', 'Confirmed'), H(-14, U.RESEARCH.id, 'Confirmed', 'Scheduled', 'Scheduled'), H(-1, U.RESEARCH.id, 'Scheduled', 'Rescheduled', 'Moved to the following week at the request of the coordinator.')] }),
      APPT(9, { userId: U.RESEARCH.id, innovatorName: U.RESEARCH.name, contactEmail: U.RESEARCH.email, contactPhone: U.RESEARCH.phone, projectName: 'Offline-first sickle cell screening register', projectId: 'PRJ-2026-0007',
        problemSolved: 'Screening camps keep paper registers; people who test positive are lost between camp and hospital.',
        innovationDescription: 'An offline camp application tracks screening, referral and counselling on a district waiting list.',
        targetOrganizationId: O.ENERGY, department: 'Health programme', purpose: 'Other', preferredDate: day(-18), preferredTime: '12:00', meetingType: 'Online',
        message: 'Does the foundation fund health registers?', presentation: '1. Problem 2. Application 3. Camp results',
        status: 'Cancelled', reviewNote: 'Cancelled by the requester — the applicant will approach a health agency instead.',
        history: [H(-25, U.RESEARCH.id, null, 'Draft', 'Draft'), H(-24, U.RESEARCH.id, 'Draft', 'Submitted', 'Submitted'), H(-23, U.SPONSOR.id, 'Submitted', 'Under Review', 'Under review'), H(-21, U.RESEARCH.id, 'Under Review', 'Cancelled', 'Cancelled by the requester — the applicant will approach a health agency instead.')] }),
      APPT(10, { userId: U.INNOV2.id, innovatorName: U.INNOV2.name, contactEmail: U.INNOV2.email, contactPhone: U.INNOV2.phone, projectName: 'Paddy-straw baling logistics marketplace', projectId: 'PRJ-2026-0006',
        problemSolved: 'Small holdings cannot afford balers and contractors have no public schedule.',
        innovationDescription: 'A booking board lists balers within a radius; neighbours share a machine-day.',
        targetOrganizationId: O.ENERGY, department: 'Prototype funding programme', purpose: 'Funding discussion', preferredDate: day(18), preferredTime: '15:00', meetingType: 'Online',
        message: 'Draft — not submitted yet.', presentation: '1. Problem 2. Booking board 3. Paper trial results',
        status: 'Draft', history: [H(0, U.INNOV2.id, null, 'Draft', 'Draft saved')] }),
    ];
    A.forEach((a) => d.appointments.push(a));
    A.forEach((a, i) => a.history.forEach((h, j) => d.appointment_history.push({ id: `APH-2026-${pad(i * 10 + j + 1)}`, appointmentId: a.id, fromStatus: h.from, toStatus: h.to, by: h.by, note: h.note, at: h.at, demo: true })));
    const SLOT = (n, o) => Object.assign({ id: `SLOT-2026-${pad(n)}`, orgId: O.WATER, start: '11:00', end: '11:30', mode: 'online', location: '', status: 'open', appointmentId: null, createdBy: U.ORG.id, demo: true, createdAt: ago(10) }, o);
    d.appointment_slots.push(
      SLOT(1, { date: day(3), status: 'booked', appointmentId: 'APT-2026-0001' }),
      SLOT(2, { date: day(3), start: '11:30', end: '12:00', status: 'open' }),
      SLOT(3, { date: day(3), start: '12:00', end: '12:30', status: 'blocked', location: 'Staff meeting' }),
      SLOT(4, { date: day(5), start: '10:00', end: '10:30', mode: 'offline', location: 'Water utility office, Satara (sample)', status: 'open' }),
      SLOT(5, { date: day(5), start: '10:30', end: '11:00', status: 'open' }),
      SLOT(6, { date: day(7), start: '15:00', end: '15:30', status: 'open' }),
      SLOT(7, { orgId: O.ENERGY, date: day(6), start: '15:00', end: '15:45', status: 'open', createdBy: U.SPONSOR.id }),
      SLOT(8, { orgId: O.SKILL, date: day(10), start: '10:30', end: '11:00', status: 'open', createdBy: U.RESEARCH.id }));

    /* ---------------- sponsorship: nine types, opportunities, applications, milestones, disbursements ---------------- */
    const SP = (n, o) => Object.assign({ id: `SPN-2026-${pad(n)}`, sponsorId: O.ENERGY, status: 'Active', tags: [], createdAt: ago(15), updatedAt: ago(5), demo: true }, o);
    d.sponsorships.push(
      SP(1, { title: 'Demo Prototype Development Funding', type: 'Prototype development funding', amount: 300000, category: 'energy', deadline: day(21), eligibility: ['Working prototype or validated design', 'Project published on IRL', 'A bill of materials and test results'], description: 'Demo opportunity of the sample sponsor: prototype development funding for clean-energy projects with a working prototype. Not a real grant.' }),
      SP(2, { title: 'Demo Equipment Support: sensors and lab kit', type: 'Equipment support', amount: 75000, category: 'energy', deadline: day(16), eligibility: ['Project under testing', 'Institutional or community partner for installation'], description: 'Demo opportunity: equipment support in kind for sensing and measurement kits.' }),
      SP(3, { title: 'Demo Field Trial Support', type: 'Technical support', sponsorId: O.WATER, amount: null, amountText: 'In-kind: field trial at three sites and staff time', category: 'water', deadline: day(26), eligibility: ['Project published on IRL', 'Consent letter from a partner'], description: 'Demo opportunity of the sample water utility: a field trial with technical support.' }),
      SP(4, { title: 'Sample Student Incubation Cohort', type: 'Incubation', sponsorId: O.SKILL, amount: 50000, amountText: 'Seed amount plus six months of incubation', category: 'education', deadline: day(31), eligibility: ['Team with a student member', 'Prototype or pilot'], description: 'Sample university cohort for student teams.' }),
      SP(5, { title: 'Demo Mentorship Programme', type: 'Mentorship', amount: 0, amountText: 'Mentor hours, no cash funding', category: 'energy', deadline: day(13), eligibility: ['Any stage'], description: 'Demo mentorship programme of the sample sponsor.' }),
      SP(6, { title: 'Demo Clean Energy Research Grant (closed)', type: 'Research funding', status: 'Closed', amount: 500000, category: 'energy', deadline: day(-3), eligibility: ['Research institution'], description: 'Closed demo opportunity shown for history.' }));
    const APP = (n, o) => Object.assign({ id: `SPA-2026-${pad(n)}`, userId: U.INNOV.id, amountRequested: null, documents: [], history: [], note: '', agreement: { status: 'Pending', at: null, reference: '' }, appliedAt: ago(9), reports: [], demo: true, createdAt: ago(9), updatedAt: ago(1) }, o);
    const SH = (days, by, from, to, note) => ({ at: ago(days), by, from, to, note });
    d.sponsorship_applications.push(
      APP(1, { sponsorshipId: 'SPN-2026-0001', projectId: 'PRJ-2026-0002', userId: U.INNOV2.id, amountRequested: 300000, need: 'Battery packs and the swapping rack for a 10 kW community plant.', status: 'Active',
        agreement: { status: 'Recorded', at: ago(7), reference: 'Demo agreement record AGE-2026-0001 (sample)' }, appliedAt: ago(11),
        reports: [{ id: 'UTR-2026-0001', type: 'utilization', title: 'Utilization report 1 (sample)', period: 'Month 1', text: 'Sample utilization report: the first milestone amount was used for eight battery packs; invoices are attached to the milestone.', submittedAt: ago(2), status: 'Submitted' }, { id: 'IMP-2026-0001', type: 'impact', title: 'Impact report 1 (sample)', period: 'Month 1', text: 'Sample impact report: four farmers moved to daytime irrigation; pump hours and kWh are recorded in the impact tracker.', submittedAt: ago(2), status: 'Submitted' }],
        history: [SH(11, U.INNOV2.id, null, 'Draft', 'Saved as draft'), SH(10, U.INNOV2.id, 'Draft', 'Submitted', 'Submitted'), SH(9, U.SPONSOR.id, 'Submitted', 'Under Review', 'Taken up by the sponsor'), SH(8, U.SPONSOR.id, 'Under Review', 'Additional Information Required', 'Please attach the sizing sheet'), SH(7, U.INNOV2.id, 'Additional Information Required', 'Under Review', 'Sizing sheet attached'), SH(7, U.SPONSOR.id, 'Under Review', 'Approved', 'Approved by the sponsor'), SH(7, U.SPONSOR.id, 'Approved', 'Agreement Pending', 'Agreement pending'), SH(6, U.SPONSOR.id, 'Agreement Pending', 'Active', 'Agreement recorded; application active')] }),
      APP(2, { sponsorshipId: 'SPN-2026-0002', projectId: 'PRJ-2026-0001', userId: U.INNOV.id, amountRequested: 60000, need: 'Ten colour sensor modules and two gateways for a field trial.', status: 'Agreement Pending', appliedAt: ago(8),
        history: [SH(8, U.INNOV.id, null, 'Draft', 'Saved as draft'), SH(8, U.INNOV.id, 'Draft', 'Submitted', 'Submitted'), SH(6, U.SPONSOR.id, 'Submitted', 'Under Review', 'Under review'), SH(3, U.SPONSOR.id, 'Under Review', 'Approved', 'Approved by the sponsor — agreement to be recorded'), SH(3, U.SPONSOR.id, 'Approved', 'Agreement Pending', 'Waiting for the agreement')] }),
      APP(3, { sponsorshipId: 'SPN-2026-0004', projectId: 'PRJ-2026-0008', userId: U.RESEARCH.id, amountRequested: 50000, need: 'Packaging unit and weighing scale.', status: 'Additional Information Required', note: 'Please add a student team member to the project collaborators.', appliedAt: ago(7),
        history: [SH(7, U.RESEARCH.id, null, 'Draft', 'Draft'), SH(6, U.RESEARCH.id, 'Draft', 'Submitted', 'Submitted'), SH(5, U.RESEARCH.id, 'Submitted', 'Under Review', 'Under review'), SH(2, U.RESEARCH.id, 'Under Review', 'Additional Information Required', 'Please add a student team member to the project collaborators.')] }),
      APP(4, { sponsorshipId: 'SPN-2026-0003', projectId: 'PRJ-2026-0001', userId: U.INNOV.id, amountRequested: null, need: 'Field trial at three hand pumps in the utility area.', status: 'Under Review', appliedAt: ago(4),
        history: [SH(4, U.INNOV.id, null, 'Draft', 'Draft'), SH(4, U.INNOV.id, 'Draft', 'Submitted', 'Submitted'), SH(3, U.ORG.id, 'Submitted', 'Under Review', 'Under review')] }),
      APP(5, { sponsorshipId: 'SPN-2026-0005', projectId: 'PRJ-2026-0006', userId: U.INNOV2.id, amountRequested: 0, need: 'Mentor hours for the booking board.', status: 'Rejected', note: 'The programme takes one project per cycle and selected another application.', appliedAt: ago(10),
        history: [SH(10, U.INNOV2.id, null, 'Draft', 'Draft'), SH(10, U.INNOV2.id, 'Draft', 'Submitted', 'Submitted'), SH(8, U.SPONSOR.id, 'Submitted', 'Under Review', 'Under review'), SH(5, U.SPONSOR.id, 'Under Review', 'Rejected', 'The programme takes one project per cycle and selected another application.')] }),
      APP(6, { sponsorshipId: 'SPN-2026-0001', projectId: 'PRJ-2026-0007', userId: U.RESEARCH.id, amountRequested: 150000, need: 'Tablets and point-of-care tests for four camps.', status: 'Submitted', appliedAt: ago(1),
        history: [SH(1, U.RESEARCH.id, null, 'Draft', 'Draft'), SH(1, U.RESEARCH.id, 'Draft', 'Submitted', 'Submitted')] }),
      APP(7, { sponsorshipId: 'SPN-2026-0002', projectId: 'PRJ-2026-0010', userId: U.INNOV2.id, amountRequested: 30000, need: 'Temperature and humidity loggers.', status: 'Draft', appliedAt: ago(0), history: [SH(0, U.INNOV2.id, null, 'Draft', 'Saved as draft')] }));
    const MS = (n, o) => Object.assign({ id: 'MS-' + pad(n), applicationId: 'SPA-2026-0001', evidence: [], submittedAt: null, approvedAt: null, paidAt: null, demo: true, createdAt: ago(6) }, o);
    d.sponsorship_milestones.push(
      MS(1, { title: 'Battery packs assembled and tested', amount: 120000, dueDate: day(-4), status: 'Paid', evidence: ['DOC-2026-0004'], submittedAt: ago(-8), approvedAt: ago(-6), paidAt: ago(-5) }),
      MS(2, { title: 'Swapping rack and pump controller integrated', amount: 100000, dueDate: day(9), status: 'Submitted', evidence: ['DOC-2026-0009'], submittedAt: ago(0) }),
      MS(3, { title: 'Field pilot completed and report submitted', amount: 80000, dueDate: day(40), status: 'Pending' }));
    d.disbursement_records.push({ id: 'DSR-2026-0001', applicationId: 'SPA-2026-0001', milestoneId: 'MS-0001', amount: 120000, date: day(-5), method: 'Bank transfer (recorded manually)', reference: 'NEFT sample reference', recordedBy: U.SPONSOR.id, note: 'Sample disbursement record; no money moved in this sandbox.', demo: true, createdAt: ago(-5) });

    /* ---------------- sandbox payments and invoices (simulated, always labelled) ---------------- */
    const PAY = (n, o) => Object.assign({ id: `PAY-2026-${pad(n)}`, currency: 'INR', provider: 'sandbox', method: 'Sandbox card', invoiceId: null, refundedAt: null, refundNote: '', sandbox: true, demo: true, customerId: 'cus_sandbox_' + n, receiptNo: 'RCPT-2026-' + pad(n), idempotencyKey: 'idem-' + n, history: [] }, o);
    const PH = (days, status, note) => ({ at: ago(days), status, note });
    d.payment_transactions.push(
      PAY(1, { userId: U.ORG.id, kind: 'org-subscription', description: 'Organization subscription — annual (demo utility)', amount: 12000, status: 'Successful', invoiceId: 'INV-2026-0001', createdAt: ago(60), history: [PH(60, 'Pending', 'Order created in sandbox'), PH(60, 'Processing', 'Sandbox authorization'), PH(60, 'Successful', 'Sandbox capture')] }),
      PAY(2, { userId: U.RESEARCH.id, kind: 'membership', description: 'Platform membership — annual (demo plan)', amount: 1199, status: 'Successful', invoiceId: 'INV-2026-0002', createdAt: ago(40), history: [PH(40, 'Pending', 'Order created in sandbox'), PH(40, 'Processing', 'Sandbox authorization'), PH(40, 'Successful', 'Sandbox capture')] }),
      PAY(3, { userId: U.INNOV2.id, kind: 'platform-service', description: 'Featured project listing — 90 days (demo service)', amount: 2500, status: 'Failed', createdAt: ago(12), history: [PH(12, 'Pending', 'Order created in sandbox'), PH(12, 'Processing', 'Sandbox authorization'), PH(12, 'Failed', 'Simulated card decline — no money charged')] }),
      PAY(4, { userId: U.SPONSOR.id, kind: 'disbursement-tracking', description: 'Approved sponsorship disbursement — DSR-2026-0001, milestone MS-0001', amount: 120000, status: 'Successful', invoiceId: 'INV-2026-0003', method: 'Bank transfer (recorded)', createdAt: ago(-5), history: [PH(-5, 'Pending', 'Record created for approval'), PH(-5, 'Successful', 'Disbursement recorded by the sponsor')] }),
      PAY(5, { userId: U.ORG.id, kind: 'platform-service', description: 'Appointment pack — 10 credits (demo service)', amount: 500, status: 'Refunded', invoiceId: 'INV-2026-0004', createdAt: ago(25), refundedAt: ago(20), refundNote: 'Service cancelled by the organization; refunded in sandbox.', history: [PH(25, 'Pending', 'Order created'), PH(25, 'Successful', 'Sandbox capture'), PH(20, 'Refunded', 'Refund issued in sandbox')] }),
      PAY(6, { userId: U.MENTOR.id, kind: 'membership', description: 'Platform membership — mentor plan (demo)', amount: 999, status: 'Pending', createdAt: ago(0), history: [PH(0, 'Pending', 'Order created; awaiting payment')] }),
      PAY(7, { userId: U.SPONSOR.id, kind: 'org-subscription', description: 'Organization subscription — annual (demo sponsor)', amount: 12000, status: 'Cancelled', createdAt: ago(33), history: [PH(33, 'Pending', 'Order created'), PH(33, 'Cancelled', 'Cancelled before payment')] }));
    const INV = (n, o) => Object.assign({ id: `INV-2026-${pad(n)}`, number: `SANDBOX-INV-2026-${pad(n)}`, currency: 'INR', status: 'Paid', sandbox: true, demo: true, notes: 'Sandbox invoice — not a tax invoice.' }, o);
    const item = (description, amount) => ({ description, amount });
    const sum = (items) => items.reduce((a, b) => a + b.amount, 0);
    const invs = [
      INV(1, { transactionId: 'PAY-2026-0001', userId: U.ORG.id, billTo: { name: 'Demo District Water Utility', email: U.ORG.email, address: 'Satara, Maharashtra (sample)', gstin: '' }, items: [item('Organization subscription, annual', 10170), item('GST 18 percent (illustrative)', 1830)], issuedAt: ago(60) }),
      INV(2, { transactionId: 'PAY-2026-0002', userId: U.RESEARCH.id, billTo: { name: U.RESEARCH.name, email: U.RESEARCH.email, address: 'Kolkata, West Bengal (sample)', gstin: '' }, items: [item('Platform membership, annual (demo plan)', 1016), item('GST 18 percent (illustrative)', 183)], issuedAt: ago(40) }),
      INV(3, { transactionId: 'PAY-2026-0004', userId: U.SPONSOR.id, billTo: { name: 'Demo Clean Energy Foundation', email: U.SPONSOR.email, address: 'Ahmedabad, Gujarat (sample)', gstin: '' }, items: [item('Approved sponsorship disbursement recorded — milestone MS-0001', 120000)], issuedAt: ago(-5), status: 'Recorded' }),
      INV(4, { transactionId: 'PAY-2026-0005', userId: U.ORG.id, billTo: { name: 'Demo District Water Utility', email: U.ORG.email, address: 'Satara, Maharashtra (sample)', gstin: '' }, items: [item('Appointment pack, 10 credits (demo service)', 500)], issuedAt: ago(25), status: 'Refunded' })];
    invs.forEach((v) => { v.amount = sum(v.items); });
    d.invoices.push(...invs);

    /* ---------------- conversations and messages ---------------- */
    const CON = (n, o) => Object.assign({ id: `CON-2026-${pad(n)}`, unread: {}, demo: true, createdAt: ago(12), updatedAt: ago(1) }, o);
    const MSG = (n, o) => Object.assign({ id: `MSG-2026-${pad(n)}`, attachments: [], readAt: null, appointmentId: null, demo: true }, o);
    d.conversations.push(
      CON(1, { participantIds: [U.INNOV.id, U.MENTOR.id], subject: 'Design review of the nitrate reader', lastText: 'The washable strip guide is a good idea for version 2.', lastAt: ago(4) }),
      CON(2, { participantIds: [U.INNOV2.id, U.SPONSOR.id], subject: 'APT-2026-0002 — micro-grid appointment', lastText: 'Sizing sheet received, thank you.', lastAt: ago(-20) }),
      CON(3, { participantIds: [U.INNOV.id, U.SUPPORT.id], subject: 'How do I share a document with a reviewer?', lastText: 'Set the access level to Authorized Evaluators.', lastAt: ago(9) }));
    d.messages.push(
      MSG(1, { conversationId: 'CON-2026-0001', senderId: U.INNOV.id, body: 'Could you look at the chamber design before the review?', at: ago(6) }),
      MSG(2, { conversationId: 'CON-2026-0001', senderId: U.MENTOR.id, body: 'Yes. Dust on the strip guide will be an issue in the field.', at: ago(5), readAt: ago(5) }),
      MSG(3, { conversationId: 'CON-2026-0001', senderId: U.INNOV.id, body: 'Agreed. A cover over the slot for version 2?', at: ago(5), readAt: ago(5) }),
      MSG(4, { conversationId: 'CON-2026-0001', senderId: U.MENTOR.id, body: 'The washable strip guide is a good idea for version 2.', at: ago(4) }),
      MSG(5, { conversationId: 'CON-2026-0002', senderId: U.INNOV2.id, body: 'Sharing the sizing sheet and the test results for the micro-grid.', at: ago(-20), appointmentId: 'APT-2026-0002', attachments: [{ documentId: 'DOC-2026-0004', name: 'Micro-grid sizing sheet.csv' }] }),
      MSG(6, { conversationId: 'CON-2026-0002', senderId: U.SPONSOR.id, body: 'Sizing sheet received, thank you.', at: ago(-20), appointmentId: 'APT-2026-0002', readAt: ago(-20) }),
      MSG(7, { conversationId: 'CON-2026-0003', senderId: U.INNOV.id, body: 'How do I share a document with a reviewer?', at: ago(9), readAt: ago(9) }),
      MSG(8, { conversationId: 'CON-2026-0003', senderId: U.SUPPORT.id, body: 'Set the access level to Authorized Evaluators.', at: ago(9) }));

    /* ---------------- notifications, outbox mail, tickets, logs ---------------- */
    const NT = (n, userId, title, body, link, type = 'info', days = 2, read = false) => ({ id: `NTF-2026-${pad(n)}`, userId, title, body, type, link, refType: '', refId: '', readAt: read ? ago(days) : null, deliveredVia: ['in-app'], demo: true, createdAt: ago(days) });
    d.notifications.push(
      NT(1, U.INNOV.id, 'Appointment scheduled', 'Your request with Demo District Water Utility is scheduled for a video call.', '/appointments/APT-2026-0001', 'success', 8),
      NT(2, U.INNOV.id, 'Information required', 'The utility asked for the calibration sheet before a meeting can be scheduled.', '/appointments/APT-2026-0004', 'warn', 2),
      NT(3, U.INNOV.id, 'Sponsorship approved', 'Your equipment support application was approved by the sponsor.', '/sponsorship/applications/SPA-2026-0002', 'success', 3),
      NT(4, U.INNOV2.id, 'Appointment follow-up sent', 'Follow-up for the micro-grid appointment was recorded.', '/appointments/APT-2026-0002', 'info', 20, true),
      NT(5, U.INNOV2.id, 'Application active', 'Agreement recorded; your prototype funding application is active.', '/sponsorship/applications/SPA-2026-0001', 'success', 6),
      NT(6, U.INNOV2.id, 'Revision required', 'The reviewer requested humidity data for the cold room project.', '/projects/PRJ-2026-0010', 'warn', 6),
      NT(7, U.INNOV2.id, 'Sponsorship rejected', 'Your mentorship application was not selected this cycle.', '/sponsorship/applications/SPA-2026-0005', 'danger', 5, true),
      NT(8, U.RESEARCH.id, 'Information required', 'Add a student team member before the incubation application can proceed.', '/sponsorship/applications/SPA-2026-0003', 'warn', 2),
      NT(9, U.ORG.id, 'New appointment request', 'A request about the flood sensor project awaits review.', '/appointments/APT-2026-0004', 'info', 8),
      NT(10, U.ORG.id, 'Appointment confirmed', 'APT-2026-0001 is scheduled with a meeting link.', '/appointments/APT-2026-0001', 'success', 8, true),
      NT(11, U.SPONSOR.id, 'New sponsorship application', 'A health register project applied to the prototype funding call.', '/sponsorship/applications/SPA-2026-0006', 'info', 1),
      NT(12, U.MOD.id, 'Projects in review', 'Three projects are waiting in the review queue.', '/innovation-hub?view=review', 'info', 2),
      NT(13, U.ADMIN.id, 'Verification request', 'Sample State Skill University submitted documents for verification.', '/admin?tab=verification', 'info', 12),
      NT(14, U.ADMIN.id, 'Reports to review', 'A report on a research post is open.', '/admin?tab=moderation', 'warn', 6),
      NT(15, U.SUPPORT.id, 'New support ticket', 'A ticket about a payment is open.', '/support', 'info', 3, true));
    d.emails.push(
      { id: 'EML-2026-0001', to: U.INNOV.email, templateKey: 'appt.approved', subject: 'Appointment APT-2026-0001 confirmed', text: 'Hello Kiran Deshmukh, your appointment with Demo District Water Utility has been confirmed. When: ' + day(3) + ' at 11:00. A reminder is sent before the meeting.', html: null, meta: { appointmentId: 'APT-2026-0001' }, status: 'outbox', provider: 'outbox', sentAt: null, error: null, demo: true, createdAt: ago(9) },
      { id: 'EML-2026-0002', to: U.INNOV.email, templateKey: 'appt.info', subject: 'Appointment APT-2026-0004: additional information required', text: 'Hello Kiran Deshmukh, Demo District Water Utility needs more information before your request can be decided.', html: null, meta: { appointmentId: 'APT-2026-0004' }, status: 'outbox', provider: 'outbox', sentAt: null, error: null, demo: true, createdAt: ago(2) },
      { id: 'EML-2026-0003', to: U.INNOV2.email, templateKey: 'appt.followup', subject: 'Follow-up: appointment APT-2026-0002 with Demo Clean Energy Foundation', text: 'Hello Sunita Rao, thank you for meeting Demo Clean Energy Foundation.', html: null, meta: { appointmentId: 'APT-2026-0002' }, status: 'outbox', provider: 'outbox', sentAt: null, error: null, demo: true, createdAt: ago(-20) });
    const TKT = (n, o) => Object.assign({ id: `TKT-2026-${pad(n)}`, priority: 'Medium', assignedTo: null, demo: true, createdAt: ago(6), updatedAt: ago(1) }, o);
    d.support_tickets.push(
      TKT(1, { userId: U.ORG.id, subject: 'Sandbox payment marked refunded', category: 'Payments', body: 'Our appointment pack payment shows as refunded. Why did that happen?', status: 'Answered', assignedTo: U.SUPPORT.id, priority: 'Medium' }),
      TKT(2, { userId: U.INNOV.id, subject: 'Wallpaper does not change on my tablet', category: 'Wallpapers & themes', body: 'Tapping a category tile changes the colour but the picture stays the same for a moment.', status: 'In Progress', assignedTo: U.SUPPORT.id, priority: 'Low' }),
      TKT(3, { userId: U.INNOV2.id, subject: 'Cannot attach a ZIP file to a project', category: 'Documents', body: 'The uploader rejects my 5 MB ZIP.', status: 'Open', priority: 'High' }),
      TKT(4, { userId: U.RESEARCH.id, subject: 'How do I add a representative to our organization profile?', category: 'Organizations', body: 'We are two coordinators and both need to review appointments.', status: 'Closed', assignedTo: U.SUPPORT.id, priority: 'Low' }));
    d.support_interactions.push(
      { id: 'SIN-2026-0001', ticketId: 'TKT-2026-0001', userId: U.SUPPORT.id, role: 'support', body: 'The appointment pack was cancelled by your organization on the payments page, so the sandbox payment was refunded. Nothing was charged in real money.', at: ago(4), internal: false, demo: true },
      { id: 'SIN-2026-0002', ticketId: 'TKT-2026-0002', userId: U.SUPPORT.id, role: 'support', body: 'The new wallpaper loads first and then crossfades in; on a slow connection that takes a moment. A gradient placeholder is shown meanwhile.', at: ago(3), internal: false, demo: true },
      { id: 'SIN-2026-0003', ticketId: 'TKT-2026-0002', userId: U.SUPPORT.id, role: 'support', body: 'Internal note: cannot reproduce on a fast connection.', at: ago(3), internal: true, demo: true },
      { id: 'SIN-2026-0004', ticketId: 'TKT-2026-0004', userId: U.SUPPORT.id, role: 'support', body: 'Organization page → Representatives → Add representative, with the member permission for appointments.', at: ago(5), internal: false, demo: true });
    const AUD = (n, userId, userName, action, detail, days, severity = 'normal') => ({ id: `AUD-2026-${pad(n)}`, userId, userName, action, detail, target: '', at: ago(days), severity, demo: true });
    d.audit_logs.push(
      AUD(1, U.ADMIN.id, U.ADMIN.name, 'org.verify', 'Verified organization Demo Clean Energy Foundation', 35, 'high'), AUD(2, U.ADMIN.id, U.ADMIN.name, 'org.verify', 'Verified organization Demo District Water Utility', 40, 'high'),
      AUD(3, U.MOD.id, U.MOD.name, 'project.publish', 'Published project PRJ-2026-0001', 10), );
    d.audit_logs.push(
      AUD(4, U.MOD.id, U.MOD.name, 'project.review', 'Requested revision for project PRJ-2026-0010', 6), AUD(5, U.MOD.id, U.MOD.name, 'problem.moderate', 'Published problem PRB-2026-0001 after verification', 18),
      AUD(6, U.SPONSOR.id, U.SPONSOR.name, 'sponsorship.approve', 'Approved sponsorship application SPA-2026-0001', 7, 'high'), AUD(7, U.SPONSOR.id, U.SPONSOR.name, 'payment.refund', 'Sandbox refund for transaction PAY-2026-0005', 20, 'high'),
      AUD(8, U.ADMIN.id, U.ADMIN.name, 'admin.wallpaper', 'Wallpaper configured for category coastal', 30), AUD(9, U.INNOV.id, U.INNOV.name, 'auth.login', 'Signed in', 1), AUD(10, 'anonymous', 'Guest', 'auth.login_failed', 'Wrong password for innovator@irl.demo', 1, 'high'));
    const ACT = (n, userId, type, refId, days) => ({ id: 'ACT-' + pad(n), userId, type, refId, meta: {}, at: ago(days) });
    d.user_activity.push(ACT(1, U.INNOV.id, 'problem.view', 'PRB-2026-0002', 1), ACT(2, U.INNOV.id, 'project.view', 'PRJ-2026-0001', 1), ACT(3, U.INNOV.id, 'appointment.create', 'APT-2026-0001', 13), ACT(4, U.INNOV.id, 'document.download', 'DOC-2026-0001', 2), ACT(5, U.INNOV2.id, 'project.create', 'PRJ-2026-0013', 8), ACT(6, U.INNOV2.id, 'sponsorship.apply', 'SPA-2026-0001', 10), ACT(7, U.INNOV2.id, 'post.create', 'POST-2026-0003', 7), ACT(8, U.INNOV.id, 'wallpaper.change', 'water', 1), ACT(9, U.INNOV.id, 'wallpaper.change', 'energy', 1), ACT(10, U.INNOV.id, 'save.project', 'PRJ-2026-0002', 9));
    d.mentor_links.push(
      { id: 'MTL-2026-0001', userId: U.INNOV.id, mentorId: U.ORG.id, status: 'Active', consentAt: ago(20), note: 'Consented to be contacted by the demo utility about water projects.', demo: true },
      { id: 'MTL-2026-0002', userId: U.INNOV2.id, mentorId: U.SPONSOR.id, status: 'Active', consentAt: ago(15), note: 'Consented to be contacted by the demo sponsor about energy projects.', demo: true });
    d.signed_links.push({ id: 'SGN-2026-0001', documentId: 'DOC-2026-0004', token: IRL.util.randomHex(8), issuedTo: U.MENTOR.id, issuedBy: U.INNOV2.id, expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(), usedAt: null, demo: true, createdAt: IRL.util.nowISO() });
  });
})();
