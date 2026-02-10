import { useState, useRef, useCallback, useEffect } from "react";
import { useNavigate } from "react-router";
import {
  Plus,
  Trash2,
  ArrowLeft,
  ArrowRight,
  Upload,
  Check,
  Image,
  MousePointer2,
  ClipboardList,
} from "lucide-react";
import { api } from "../lib/api";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "../components/ui/card";

// --- Types ---

interface SceneObjectEntry {
  id: string;
  name: string;
  file: File | null;
  preview: string | null;
}

interface DropZone {
  objectId: string;
  x_min: number;
  y_min: number;
  x_max: number;
  y_max: number;
}

// --- Step indicator ---

const STEPS = [
  { label: "Objects", icon: Image },
  { label: "Scene", icon: Upload },
  { label: "Drop Zones", icon: MousePointer2 },
  { label: "Review", icon: ClipboardList },
];

function StepIndicator({ current }: { current: number }) {
  return (
    <div className="flex items-center justify-center mb-8">
      {STEPS.map((step, i) => {
        const Icon = step.icon;
        const isActive = i === current;
        const isDone = i < current;
        return (
          <div key={i} className="flex items-center">
            <div className="flex flex-col items-center">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-colors ${
                  isDone
                    ? "bg-green-500 border-green-500 text-white"
                    : isActive
                    ? "bg-primary border-primary text-primary-foreground"
                    : "border-gray-300 text-gray-400"
                }`}
              >
                {isDone ? <Check className="h-5 w-5" /> : <Icon className="h-5 w-5" />}
              </div>
              <span
                className={`text-xs mt-1 ${
                  isActive ? "font-semibold text-foreground" : "text-muted-foreground"
                }`}
              >
                {step.label}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              <div
                className={`w-16 h-0.5 mx-2 mb-5 ${
                  i < current ? "bg-green-500" : "bg-gray-300"
                }`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

// --- Color palette for drop zones ---

const ZONE_COLORS = [
  { border: "border-blue-500", bg: "bg-blue-500/20", label: "bg-blue-500", text: "text-white" },
  { border: "border-red-500", bg: "bg-red-500/20", label: "bg-red-500", text: "text-white" },
  { border: "border-green-500", bg: "bg-green-500/20", label: "bg-green-500", text: "text-white" },
  { border: "border-yellow-500", bg: "bg-yellow-500/20", label: "bg-yellow-500", text: "text-white" },
  { border: "border-purple-500", bg: "bg-purple-500/20", label: "bg-purple-500", text: "text-white" },
  { border: "border-pink-500", bg: "bg-pink-500/20", label: "bg-pink-500", text: "text-white" },
  { border: "border-cyan-500", bg: "bg-cyan-500/20", label: "bg-cyan-500", text: "text-white" },
  { border: "border-orange-500", bg: "bg-orange-500/20", label: "bg-orange-500", text: "text-white" },
];

function getZoneColor(index: number) {
  return ZONE_COLORS[index % ZONE_COLORS.length];
}

// --- Main Component ---

export default function CreateScene() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Step 1: Objects
  const [objects, setObjects] = useState<SceneObjectEntry[]>([]);

  // Step 2: Scene
  const [sceneFile, setSceneFile] = useState<File | null>(null);
  const [scenePreview, setScenePreview] = useState<string | null>(null);
  const [statements, setStatements] = useState<string[]>([""]);

  // Step 3: Drop Zones
  const [dropZones, setDropZones] = useState<DropZone[]>([]);
  const [activeObjectId, setActiveObjectId] = useState<string | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [drawStart, setDrawStart] = useState<{ x: number; y: number } | null>(null);
  const [drawCurrent, setDrawCurrent] = useState<{ x: number; y: number } | null>(null);
  const imageContainerRef = useRef<HTMLDivElement>(null);

  // --- Step 1 handlers ---

  const addObject = () => {
    setObjects([
      ...objects,
      { id: crypto.randomUUID(), name: "", file: null, preview: null },
    ]);
  };

  const removeObject = (id: string) => {
    setObjects(objects.filter((o) => o.id !== id));
    setDropZones(dropZones.filter((dz) => dz.objectId !== id));
  };

  const updateObjectName = (id: string, name: string) => {
    setObjects(objects.map((o) => (o.id === id ? { ...o, name } : o)));
  };

  const updateObjectFile = (id: string, file: File) => {
    const preview = URL.createObjectURL(file);
    setObjects(
      objects.map((o) => (o.id === id ? { ...o, file, preview } : o))
    );
  };

  // --- Step 2 handlers ---

  const handleSceneFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSceneFile(file);
      setScenePreview(URL.createObjectURL(file));
    }
  };

  // --- Step 3 handlers: Draw rectangles ---

  const getNormalizedCoords = useCallback(
    (clientX: number, clientY: number) => {
      const container = imageContainerRef.current;
      if (!container) return { x: 0, y: 0 };
      const rect = container.getBoundingClientRect();
      const x = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const y = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
      return { x, y };
    },
    []
  );

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (!activeObjectId) return;
      e.preventDefault();
      const coords = getNormalizedCoords(e.clientX, e.clientY);
      setIsDrawing(true);
      setDrawStart(coords);
      setDrawCurrent(coords);
    },
    [activeObjectId, getNormalizedCoords]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (!isDrawing) return;
      e.preventDefault();
      const coords = getNormalizedCoords(e.clientX, e.clientY);
      setDrawCurrent(coords);
    },
    [isDrawing, getNormalizedCoords]
  );

  const handleMouseUp = useCallback(() => {
    if (!isDrawing || !drawStart || !drawCurrent || !activeObjectId) {
      setIsDrawing(false);
      return;
    }

    const x_min = Math.min(drawStart.x, drawCurrent.x);
    const y_min = Math.min(drawStart.y, drawCurrent.y);
    const x_max = Math.max(drawStart.x, drawCurrent.x);
    const y_max = Math.max(drawStart.y, drawCurrent.y);

    // Minimum size check
    if (x_max - x_min > 0.02 && y_max - y_min > 0.02) {
      // Replace existing zone for this object or add new
      setDropZones((prev) => {
        const filtered = prev.filter((dz) => dz.objectId !== activeObjectId);
        return [
          ...filtered,
          {
            objectId: activeObjectId,
            x_min: Math.round(x_min * 1000) / 1000,
            y_min: Math.round(y_min * 1000) / 1000,
            x_max: Math.round(x_max * 1000) / 1000,
            y_max: Math.round(y_max * 1000) / 1000,
          },
        ];
      });
    }

    setIsDrawing(false);
    setDrawStart(null);
    setDrawCurrent(null);
  }, [isDrawing, drawStart, drawCurrent, activeObjectId]);

  const removeDropZone = (objectId: string) => {
    setDropZones(dropZones.filter((dz) => dz.objectId !== objectId));
  };

  // Handle mouse leave to finalize drawing
  useEffect(() => {
    const handleGlobalMouseUp = () => {
      if (isDrawing) {
        handleMouseUp();
      }
    };
    window.addEventListener("mouseup", handleGlobalMouseUp);
    return () => window.removeEventListener("mouseup", handleGlobalMouseUp);
  }, [isDrawing, handleMouseUp]);

  // --- Validation ---

  const canGoToStep = (targetStep: number): string | null => {
    if (targetStep >= 1) {
      if (objects.length === 0) return "Add at least one object.";
      for (const obj of objects) {
        if (!obj.name.trim()) return `Object "${obj.id.slice(0, 4)}..." needs a name.`;
        if (!obj.file) return `Object "${obj.name || "unnamed"}" needs an image.`;
      }
    }
    if (targetStep >= 2) {
      if (!sceneFile) return "Upload a scene background image.";
      const validStatements = statements.filter((s) => s.trim());
      if (validStatements.length === 0) return "Add at least one statement/instruction.";
    }
    if (targetStep >= 3) {
      // Drop zones are optional to enter step 3, but required for step 4
    }
    if (targetStep >= 4) {
      if (dropZones.length !== objects.length) {
        const missing = objects.filter(
          (o) => !dropZones.find((dz) => dz.objectId === o.id)
        );
        return `Define drop zones for: ${missing.map((m) => m.name).join(", ")}`;
      }
    }
    return null;
  };

  const goNext = () => {
    const err = canGoToStep(step + 1);
    if (err) {
      setError(err);
      return;
    }
    setError("");
    setStep(step + 1);
  };

  const goBack = () => {
    setError("");
    setStep(step - 1);
  };

  // --- Submit ---

  const handleSubmit = async () => {
    const err = canGoToStep(4);
    if (err) {
      setError(err);
      return;
    }

    try {
      setIsSubmitting(true);
      setError("");

      const formData = new FormData();
      const validStatements = statements.filter((s) => s.trim()).map((s) => s.trim());
      formData.append("statements", JSON.stringify(validStatements));
      formData.append("scene_image", sceneFile!);

      // Build objects_data and append object images in matching order
      const objectsData = objects.map((obj) => ({ name: obj.name.trim() }));
      formData.append("objects_data", JSON.stringify(objectsData));

      objects.forEach((obj) => {
        formData.append("object_images", obj.file!);
      });

      // Build drop_zones with object_index
      const dropZonesData = dropZones.map((dz) => {
        const objectIndex = objects.findIndex((o) => o.id === dz.objectId);
        return {
          object_index: objectIndex,
          x_min: dz.x_min,
          y_min: dz.y_min,
          x_max: dz.x_max,
          y_max: dz.y_max,
        };
      });
      formData.append("drop_zones", JSON.stringify(dropZonesData));

      await api.scenes.create(formData);
      navigate("/scenes");
    } catch (err: any) {
      setError(err.message || "Failed to create scene");
    } finally {
      setIsSubmitting(false);
    }
  };

  // --- Drawing rectangle preview ---

  const drawingRect =
    isDrawing && drawStart && drawCurrent
      ? {
          left: `${Math.min(drawStart.x, drawCurrent.x) * 100}%`,
          top: `${Math.min(drawStart.y, drawCurrent.y) * 100}%`,
          width: `${Math.abs(drawCurrent.x - drawStart.x) * 100}%`,
          height: `${Math.abs(drawCurrent.y - drawStart.y) * 100}%`,
        }
      : null;

  // --- Render ---

  return (
    <div className="container mx-auto py-6 space-y-6 max-w-4xl">
      <div className="flex items-center gap-4">
        <Button variant="ghost" onClick={() => navigate("/scenes")}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
        <h1 className="text-3xl font-bold">Create Scene</h1>
      </div>

      <StepIndicator current={step} />

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      )}

      {/* Step 1: Add Objects */}
      {step === 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Step 1: Add Objects</CardTitle>
            <p className="text-sm text-muted-foreground">
              Add the draggable objects for this scene. Each object needs a name
              and an image.
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            {objects.map((obj, index) => (
              <div
                key={obj.id}
                className="flex items-start gap-4 p-4 border rounded-lg"
              >
                <div className="flex-shrink-0 w-20 h-20 border-2 border-dashed rounded-lg overflow-hidden flex items-center justify-center bg-gray-50">
                  {obj.preview ? (
                    <img
                      src={obj.preview}
                      alt={obj.name}
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <Image className="h-8 w-8 text-gray-300" />
                  )}
                </div>
                <div className="flex-1 space-y-2">
                  <div>
                    <Label>Object {index + 1} Name</Label>
                    <Input
                      value={obj.name}
                      onChange={(e) => updateObjectName(obj.id, e.target.value)}
                      placeholder="e.g., Apple, Cat, Ball..."
                    />
                  </div>
                  <div>
                    <Label>Image</Label>
                    <Input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) updateObjectFile(obj.id, file);
                      }}
                    />
                  </div>
                </div>
                <Button
                  variant="destructive"
                  size="icon"
                  onClick={() => removeObject(obj.id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}

            <Button variant="outline" onClick={addObject} className="w-full">
              <Plus className="h-4 w-4 mr-2" />
              Add Object
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Step 2: Upload Scene */}
      {step === 1 && (
        <Card>
          <CardHeader>
            <CardTitle>Step 2: Scene Background & Statements</CardTitle>
            <p className="text-sm text-muted-foreground">
              Upload the scene background image and add instruction statements.
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Scene Background Image</Label>
              <Input
                type="file"
                accept="image/*"
                onChange={handleSceneFileChange}
              />
              {scenePreview && (
                <div className="mt-3 border rounded overflow-hidden">
                  <img
                    src={scenePreview}
                    alt="Scene preview"
                    className="w-full h-auto max-h-80 object-contain bg-gray-50"
                  />
                </div>
              )}
            </div>

            <div className="space-y-3">
              <Label>Statements / Instructions</Label>
              <p className="text-xs text-muted-foreground">
                Add one or more instruction statements for this scene.
              </p>
              {statements.map((stmt, index) => (
                <div key={index} className="flex gap-2">
                  <Input
                    value={stmt}
                    onChange={(e) => {
                      const updated = [...statements];
                      updated[index] = e.target.value;
                      setStatements(updated);
                    }}
                    placeholder={`e.g., Place the ${objects[index]?.name || "apple"} on the table`}
                  />
                  {statements.length > 1 && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() =>
                        setStatements(statements.filter((_, i) => i !== index))
                      }
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setStatements([...statements, ""])}
              >
                <Plus className="h-4 w-4 mr-1" />
                Add Statement
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 3: Define Drop Zones */}
      {step === 2 && (
        <Card>
          <CardHeader>
            <CardTitle>Step 3: Define Drop Zones</CardTitle>
            <p className="text-sm text-muted-foreground">
              Select an object from the list, then click and drag on the scene
              image to draw its drop zone.
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Object selector */}
            <div className="flex flex-wrap gap-2">
              {objects.map((obj, i) => {
                const hasZone = dropZones.some((dz) => dz.objectId === obj.id);
                const isActive = activeObjectId === obj.id;
                const color = getZoneColor(i);
                return (
                  <button
                    key={obj.id}
                    type="button"
                    onClick={() => setActiveObjectId(isActive ? null : obj.id)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg border-2 transition-all ${
                      isActive
                        ? `${color.border} ${color.bg} ring-2 ring-offset-1`
                        : hasZone
                        ? `${color.border} bg-white`
                        : "border-gray-300 bg-white hover:border-gray-400"
                    }`}
                  >
                    {obj.preview && (
                      <img
                        src={obj.preview}
                        alt={obj.name}
                        className="w-6 h-6 object-contain"
                      />
                    )}
                    <span className="text-sm font-medium">{obj.name}</span>
                    {hasZone && <Check className="h-4 w-4 text-green-600" />}
                  </button>
                );
              })}
            </div>

            {!activeObjectId && (
              <p className="text-sm text-amber-600 bg-amber-50 px-3 py-2 rounded">
                Select an object above to start drawing its drop zone.
              </p>
            )}

            {/* Scene image + drawing canvas */}
            <div
              ref={imageContainerRef}
              className={`relative border-2 rounded overflow-hidden select-none ${
                activeObjectId ? "cursor-crosshair border-primary" : "border-gray-300"
              }`}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
            >
              <img
                src={scenePreview!}
                alt="Scene"
                className="w-full h-auto pointer-events-none"
                draggable={false}
              />

              {/* Existing drop zones */}
              {dropZones.map((dz) => {
                const objIndex = objects.findIndex((o) => o.id === dz.objectId);
                const obj = objects[objIndex];
                const color = getZoneColor(objIndex);
                if (!obj) return null;
                return (
                  <div
                    key={dz.objectId}
                    className={`absolute border-2 ${color.border} ${color.bg} rounded pointer-events-none`}
                    style={{
                      left: `${dz.x_min * 100}%`,
                      top: `${dz.y_min * 100}%`,
                      width: `${(dz.x_max - dz.x_min) * 100}%`,
                      height: `${(dz.y_max - dz.y_min) * 100}%`,
                    }}
                  >
                    <span
                      className={`absolute -top-5 left-0 text-xs ${color.label} ${color.text} px-1.5 py-0.5 rounded whitespace-nowrap`}
                    >
                      {obj.name}
                    </span>
                  </div>
                );
              })}

              {/* Active drawing rectangle */}
              {drawingRect && (
                <div
                  className="absolute border-2 border-dashed border-primary bg-primary/10 rounded pointer-events-none"
                  style={drawingRect}
                />
              )}
            </div>

            {/* Drop zone list */}
            {dropZones.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-sm font-medium">Defined Drop Zones:</h4>
                {dropZones.map((dz) => {
                  const obj = objects.find((o) => o.id === dz.objectId);
                  return (
                    <div
                      key={dz.objectId}
                      className="flex items-center justify-between px-3 py-2 border rounded text-sm"
                    >
                      <div className="flex items-center gap-2">
                        {obj?.preview && (
                          <img
                            src={obj.preview}
                            alt={obj?.name}
                            className="w-6 h-6 object-contain"
                          />
                        )}
                        <span className="font-medium">{obj?.name}</span>
                        <span className="text-muted-foreground">
                          ({dz.x_min.toFixed(2)}, {dz.y_min.toFixed(2)}) &rarr; (
                          {dz.x_max.toFixed(2)}, {dz.y_max.toFixed(2)})
                        </span>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeDropZone(dz.objectId)}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Step 4: Review & Submit */}
      {step === 3 && (
        <Card>
          <CardHeader>
            <CardTitle>Step 4: Review & Submit</CardTitle>
            <p className="text-sm text-muted-foreground">
              Review your scene before submitting.
            </p>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Statements */}
            <div>
              <h4 className="text-sm font-medium text-muted-foreground mb-1">
                Statements ({statements.filter((s) => s.trim()).length})
              </h4>
              <ul className="list-disc list-inside space-y-1">
                {statements
                  .filter((s) => s.trim())
                  .map((s, i) => (
                    <li key={i} className="text-base">{s}</li>
                  ))}
              </ul>
            </div>

            {/* Objects */}
            <div>
              <h4 className="text-sm font-medium text-muted-foreground mb-2">
                Objects ({objects.length})
              </h4>
              <div className="flex gap-3 flex-wrap">
                {objects.map((obj) => (
                  <div
                    key={obj.id}
                    className="flex items-center gap-2 border rounded px-3 py-2"
                  >
                    {obj.preview && (
                      <img
                        src={obj.preview}
                        alt={obj.name}
                        className="w-10 h-10 object-contain"
                      />
                    )}
                    <span className="text-sm font-medium">{obj.name}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Scene with zones */}
            <div>
              <h4 className="text-sm font-medium text-muted-foreground mb-2">
                Scene with Drop Zones
              </h4>
              <div className="relative border rounded overflow-hidden">
                <img
                  src={scenePreview!}
                  alt="Scene"
                  className="w-full h-auto"
                />
                {dropZones.map((dz) => {
                  const objIndex = objects.findIndex(
                    (o) => o.id === dz.objectId
                  );
                  const obj = objects[objIndex];
                  const color = getZoneColor(objIndex);
                  if (!obj) return null;
                  return (
                    <div
                      key={dz.objectId}
                      className={`absolute border-2 ${color.border} ${color.bg} rounded`}
                      style={{
                        left: `${dz.x_min * 100}%`,
                        top: `${dz.y_min * 100}%`,
                        width: `${(dz.x_max - dz.x_min) * 100}%`,
                        height: `${(dz.y_max - dz.y_min) * 100}%`,
                      }}
                    >
                      <span
                        className={`absolute -top-5 left-0 text-xs ${color.label} ${color.text} px-1.5 py-0.5 rounded whitespace-nowrap`}
                      >
                        {obj.name}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Drop zone details */}
            <div>
              <h4 className="text-sm font-medium text-muted-foreground mb-2">
                Drop Zone Coordinates
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {dropZones.map((dz) => {
                  const obj = objects.find((o) => o.id === dz.objectId);
                  return (
                    <div
                      key={dz.objectId}
                      className="flex items-center gap-2 px-3 py-2 border rounded text-sm"
                    >
                      {obj?.preview && (
                        <img
                          src={obj.preview}
                          alt={obj?.name}
                          className="w-6 h-6 object-contain"
                        />
                      )}
                      <span className="font-medium">{obj?.name}:</span>
                      <span className="text-muted-foreground">
                        ({dz.x_min}, {dz.y_min}) &rarr; ({dz.x_max}, {dz.y_max})
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Navigation buttons */}
      <div className="flex justify-between">
        <Button
          variant="outline"
          onClick={step === 0 ? () => navigate("/scenes") : goBack}
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          {step === 0 ? "Cancel" : "Back"}
        </Button>

        {step < 3 ? (
          <Button onClick={goNext}>
            Next
            <ArrowRight className="h-4 w-4 ml-2" />
          </Button>
        ) : (
          <Button onClick={handleSubmit} disabled={isSubmitting}>
            {isSubmitting ? "Creating Scene..." : "Create Scene"}
          </Button>
        )}
      </div>
    </div>
  );
}
