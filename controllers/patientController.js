const Patient = require('../models/Patient');

const getPatients = async (req, res) => {
  try {
    const { search, owner } = req.query;
    const filter = { isDeleted: false };
    if (owner) filter.owner = owner;
    if (search) {
      filter.$or = [
        { name:      { $regex: search, $options: 'i' } },
        { microchip: { $regex: search, $options: 'i' } },
      ];
    }
    const patients = await Patient.find(filter).populate('owner', 'firstName lastName phone').sort({ createdAt: -1 });
    res.json(patients);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const getPatient = async (req, res) => {
  try {
    const patient = await Patient.findById(req.params.id).populate('owner', 'firstName lastName phone email');
    if (!patient) return res.status(404).json({ message: 'Patient not found' });
    res.json(patient);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const createPatient = async (req, res) => {
  try {
    const patient = await Patient.create(req.body);
    res.status(201).json(await patient.populate('owner', 'firstName lastName phone'));
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

const updatePatient = async (req, res) => {
  try {
    const patient = await Patient.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })
      .populate('owner', 'firstName lastName phone');
    if (!patient) return res.status(404).json({ message: 'Patient not found' });
    res.json(patient);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

const deletePatient = async (req, res) => {
  try {
    await Patient.findByIdAndUpdate(req.params.id, { isDeleted: true });
    res.json({ message: 'Patient removed' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/patients/:id/allergies
const addAllergen = async (req, res) => {
  try {
    const patient = await Patient.findById(req.params.id);
    if (!patient) return res.status(404).json({ message: 'Patient not found' });
    patient.allergies.push(req.body);
    await patient.save();
    res.json(patient);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// DELETE /api/patients/:id/allergies/:allergyId
const removeAllergen = async (req, res) => {
  try {
    const patient = await Patient.findById(req.params.id);
    patient.allergies = patient.allergies.filter(a => a._id.toString() !== req.params.allergyId);
    await patient.save();
    res.json(patient);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

module.exports = { getPatients, getPatient, createPatient, updatePatient, deletePatient, addAllergen, removeAllergen };