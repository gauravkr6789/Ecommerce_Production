import mongoose from "mongoose";
import Address from "../model/address.model.js";

const validateAddress = (data) => {
  const required = ["fullName", "phone", "address", "city", "state", "pincode"];
  for (const field of required) {
    if (data[field] !== undefined && (typeof data[field] !== "string" || !data[field].trim())) return `${field} is required`;
  }
  if (data.phone !== undefined && !/^\+?[0-9\s-]{8,15}$/.test(data.phone.trim())) return "Enter a valid phone number";
  if (data.pincode !== undefined && !/^[0-9A-Za-z -]{4,10}$/.test(data.pincode.trim())) return "Enter a valid postal code";
  return null;
};

export const createAddress = async (req, res) => {
  try {
    const fields = ["fullName", "phone", "address", "city", "state", "pincode"];
    const payload = Object.fromEntries(fields.map((key) => [key, String(req.body[key] || "").trim()]));
    const error = validateAddress(payload);
    if (error) return res.status(400).json({ success: false, message: error });
    const hasAddress = await Address.exists({ user: req.user._id });
    const shouldBeDefault = Boolean(req.body.isDefault) || !hasAddress;
    if (shouldBeDefault) await Address.updateMany({ user: req.user._id }, { $set: { isDefault: false } });
    const address = await Address.create({ ...payload, user: req.user._id, isDefault: shouldBeDefault });
    return res.status(201).json({ success: true, message: "Address created successfully", data: address });
  } catch (error) {
    console.error("Create address error:", error.message);
    return res.status(500).json({ success: false, message: "Unable to create address" });
  }
};

export const getAddresses = async (req, res) => {
  try {
    const addresses = await Address.find({ user: req.user._id }).sort({ isDefault: -1, createdAt: -1 });
    return res.status(200).json({ success: true, message: "Addresses fetched successfully", data: addresses });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Unable to fetch addresses" });
  }
};

export const getAddressById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(400).json({ success: false, message: "Invalid address ID" });
    const address = await Address.findOne({ _id: req.params.id, user: req.user._id });
    if (!address) return res.status(404).json({ success: false, message: "Address not found" });
    return res.status(200).json({ success: true, message: "Address fetched successfully", data: address });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Unable to fetch address" });
  }
};

export const updateAddress = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(400).json({ success: false, message: "Invalid address ID" });
    const address = await Address.findOne({ _id: req.params.id, user: req.user._id });
    if (!address) return res.status(404).json({ success: false, message: "Address not found" });
    const allowed = ["fullName", "phone", "address", "city", "state", "pincode"];
    const updates = {};
    for (const key of allowed) if (req.body[key] !== undefined) updates[key] = String(req.body[key]).trim();
    const error = validateAddress(updates);
    if (error) return res.status(400).json({ success: false, message: error });
    if (req.body.isDefault === true) {
      await Address.updateMany({ user: req.user._id, _id: { $ne: address._id } }, { $set: { isDefault: false } });
      updates.isDefault = true;
    } else if (req.body.isDefault === false) {
      updates.isDefault = false;
    }
    Object.assign(address, updates);
    await address.save();
    return res.status(200).json({ success: true, message: "Address updated successfully", data: address });
  } catch (error) {
    console.error("Update address error:", error.message);
    return res.status(500).json({ success: false, message: "Unable to update address" });
  }
};

export const deleteAddress = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(400).json({ success: false, message: "Invalid address ID" });
    const address = await Address.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!address) return res.status(404).json({ success: false, message: "Address not found" });
    if (address.isDefault) {
      const nextAddress = await Address.findOne({ user: req.user._id }).sort({ createdAt: -1 });
      if (nextAddress) { nextAddress.isDefault = true; await nextAddress.save(); }
    }
    return res.status(200).json({ success: true, message: "Address deleted successfully", data: null });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Unable to delete address" });
  }
};
