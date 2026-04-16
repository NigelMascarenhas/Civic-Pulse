import { Request, Response } from "express";
import axios from "axios";

const OPENROUTE_BASE = "https://api.openrouteservice.org/v2";

const allowedProfiles = new Set([
  "driving-car",
  "foot-walking",
  "cycling-regular",
]);

/**
 * Proxy OpenRouteService directions so the API key stays on the server.
 * @route GET /api/navigation/directions
 */
export const getDirections = async (req: Request, res: Response) => {
  const apiKey = process.env.OPENROUTE_API_KEY?.trim();
  if (!apiKey) {
    return res.status(503).json({
      success: false,
      message:
        "Directions are not configured. Set OPENROUTE_API_KEY on the server.",
    });
  }

  const {
    startLat,
    startLng,
    endLat,
    endLng,
    profile = "driving-car",
  } = req.query;

  const slat = parseFloat(String(startLat));
  const slng = parseFloat(String(startLng));
  const elat = parseFloat(String(endLat));
  const elng = parseFloat(String(endLng));
  const p = String(profile);

  if (
    !Number.isFinite(slat) ||
    !Number.isFinite(slng) ||
    !Number.isFinite(elat) ||
    !Number.isFinite(elng)
  ) {
    return res.status(400).json({
      success: false,
      message:
        "Invalid coordinates. Required query params: startLat, startLng, endLat, endLng",
    });
  }

  if (!allowedProfiles.has(p)) {
    return res.status(400).json({
      success: false,
      message: `Invalid profile. Allowed: ${[...allowedProfiles].join(", ")}`,
    });
  }

  try {
    const url = `${OPENROUTE_BASE}/directions/${p}?start=${slng},${slat}&end=${elng},${elat}`;
    const response = await axios.get(url, {
      headers: {
        Authorization: apiKey,
        "Content-Type": "application/json",
      },
      timeout: 25000,
      maxContentLength: 50 * 1024 * 1024,
    });

    const body =
      typeof response.data === "object" && response.data !== null
        ? response.data
        : {};
    return res.json({ ...body, success: true });
  } catch (error: any) {
    const status = error.response?.status || 502;
    const detail =
      error.response?.data?.error?.message ||
      error.message ||
      "OpenRouteService request failed";
    return res.status(status >= 400 && status < 600 ? status : 502).json({
      success: false,
      message: detail,
    });
  }
};
