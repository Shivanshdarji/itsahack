"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, PerspectiveCamera } from "@react-three/drei";
import { useRef, useEffect } from "react";
import * as THREE from "three";

interface TPPCameraProps {
    targetPos: [number, number, number];
    offset?: [number, number, number];
}

/**
 * A robust Third-Person Perspective (TPP) camera that follows a target with stable orbiting.
 * Designed for "PUBG-style" movement where the camera follows the target but allows 360-degree orbit.
 */
export default function TPPCamera({ targetPos, offset = [0, 6, 12] }: TPPCameraProps) {
    const { camera } = useThree();
    const controlsRef = useRef<any>(null);
    const lastTarget = useRef(new THREE.Vector3(targetPos[0], targetPos[1] + 1.5, targetPos[2]));
    const initialized = useRef(false);

    // Initial setup: Slam camera into position relative to target
    useEffect(() => {
        if (camera && controlsRef.current && !initialized.current) {
            const currentTarget = new THREE.Vector3(targetPos[0], targetPos[1] + 1.5, targetPos[2]);
            
            // Set starting position at an offset from target
            camera.position.set(
                currentTarget.x + offset[0],
                currentTarget.y + offset[1],
                currentTarget.z + offset[2]
            );
            
            controlsRef.current.target.copy(currentTarget);
            lastTarget.current.copy(currentTarget);
            controlsRef.current.update();
            
            initialized.current = true;
            console.log("🚀 TPP Camera Initialized at:", targetPos);
        }
    }, [camera, targetPos, offset]);

    useFrame(() => {
        if (!controlsRef.current || !camera) return;

        const currentTarget = new THREE.Vector3(targetPos[0], targetPos[1] + 1.5, targetPos[2]);
        const dist = currentTarget.distanceTo(lastTarget.current);
        
        // If the target has moved, shift the camera by the same amount to maintain relative orbit
        if (dist > 0.0001) {
            if (dist > 5) {
                // Large jump (teleport/reset): Snap camera to new position maintaining current relative vector
                const relativeVector = camera.position.clone().sub(lastTarget.current);
                camera.position.copy(currentTarget).add(relativeVector);
            } else {
                // Small movement: Add delta to camera position
                const delta = currentTarget.clone().sub(lastTarget.current);
                camera.position.add(delta);
            }
            
            // Sync control target to new position
            controlsRef.current.target.copy(currentTarget);
            lastTarget.current.copy(currentTarget);
        }
        
        // Always update controls to handle damping and user interaction
        controlsRef.current.update();
    });

    return (
        <>
            <PerspectiveCamera makeDefault fov={50} />
            <OrbitControls
                ref={controlsRef}
                enablePan={false}
                enableDamping={false} // Disable damping for "stiff" responsive feel (PUBG Style)
                rotateSpeed={1.2}     // Increased for more immediate response
                minDistance={6}
                maxDistance={50}
                maxPolarAngle={Math.PI / 1.6} 
                minPolarAngle={0.05}
            />
        </>
    );
}
