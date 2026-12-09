"""Registration regressions for Schwabingen’s scarf and presenting hand."""
import importlib.util
import unittest
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('neighbors', ROOT / 'tools/build-neighbor-sprites.py')
builder = importlib.util.module_from_spec(spec)
spec.loader.exec_module(builder)


class CrownTests(unittest.TestCase):
    def test_complete_rounded_crown_in_every_direction(self):
        _, poses = builder.source_views('schwabingen', 2)
        for index, pose in enumerate(poses):
            with self.subTest(view=index):
                alpha = np.array(pose)[:, :, 3]
                top = np.where(alpha.max(axis=1) > 128)[0][0]
                self.assertGreater(top, 0, 'keep a transparent gutter')
                self.assertLess(np.count_nonzero(alpha[top] > 128), 25,
                                'a wide flat first row means the crown was cut at the sheet boundary')


    def test_presentation_leaves_apron_and_soles_in_place(self):
        _, (front, _, _) = builder.source_views('schwabingen', 2)
        point = builder.action_arc(front, 'schwabingen', 'point')
        rest, raised = np.array(point[0]), np.array(point[12])
        np.testing.assert_array_equal(rest, np.array(point[-1]))
        np.testing.assert_allclose(raised[85:138, 30:92], rest[85:138, 30:92], atol=1)
        np.testing.assert_allclose(raised[158:], rest[158:], atol=1)
        np.testing.assert_allclose(raised[96,96], rest[110,99], atol=1)


if __name__ == '__main__':
    unittest.main()
